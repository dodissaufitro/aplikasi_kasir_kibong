<?php

namespace Tests\Feature\Pos;

use App\Models\Inventory;
use App\Models\Payment;
use App\Models\Product;
use App\Models\Sale;
use App\Models\User;
use Database\Seeders\PosDemoSeeder;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MidtransWebhookTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleAndPermissionSeeder::class);
        $this->seed(PosDemoSeeder::class);
        config()->set('midtrans.server_key', 'SB-Mid-server-TESTKEY123');
        config()->set('midtrans.is_production', false);
    }

    public function test_midtrans_webhook_signature_validation_idempotency_and_refund(): void
    {
        $admin = User::where('email', 'superadmin@kibongpos.id')->firstOrFail();
        $product = Product::where('sku', 'SKU-003')->firstOrFail();

        // Open shift
        $this->actingAs($admin)->post('/shifts/open', ['opening_cash' => 100000])->assertRedirect();

        // Clear server_key briefly during checkout so Snap HTTP call isn't fired in offline test,
        // then restore server_key for webhook signature verification
        config()->set('midtrans.server_key', '');
        $res = $this->actingAs($admin)->postJson('/pos/checkout', [
            'items' => [['product_id' => $product->id, 'qty' => 2]],
            'payments' => [['payment_method' => 'midtrans', 'amount' => 31080]],
        ]);
        $res->assertCreated();

        config()->set('midtrans.server_key', 'SB-Mid-server-TESTKEY123');

        $sale = Sale::findOrFail($res->json('sale.id'));
        $payment = Payment::where('sale_id', $sale->id)->firstOrFail();

        $this->assertEquals('pending', $sale->status);
        $this->assertEquals('pending', $payment->status);

        $stockBefore = (float) Inventory::where('outlet_id', $sale->outlet_id)->where('product_id', $product->id)->firstOrFail()->quantity;

        // 1. Invalid signature -> 403
        $this->postJson('/api/v1/webhooks/midtrans', [
            'order_id' => $payment->gateway_order_id,
            'status_code' => '200',
            'gross_amount' => '31080.00',
            'signature_key' => 'invalid-signature',
            'transaction_status' => 'settlement',
            'transaction_id' => 'MT-TX-123',
        ])->assertForbidden();

        // 2. Valid SHA-512 signature -> 200 & stock deducted once
        $validSignature = hash('sha512', $payment->gateway_order_id.'200'.'31080.00'.'SB-Mid-server-TESTKEY123');

        $this->postJson('/api/v1/webhooks/midtrans', [
            'order_id' => $payment->gateway_order_id,
            'status_code' => '200',
            'gross_amount' => '31080.00',
            'signature_key' => $validSignature,
            'transaction_status' => 'settlement',
            'transaction_id' => 'MT-TX-123',
            'payment_type' => 'qris',
        ])->assertOk();

        $sale->refresh();
        $payment->refresh();
        $this->assertEquals('completed', $sale->status);
        $this->assertEquals('paid', $sale->payment_status);
        $this->assertEquals('paid', $payment->status);

        $stockAfter = (float) Inventory::where('outlet_id', $sale->outlet_id)->where('product_id', $product->id)->firstOrFail()->quantity;
        $this->assertEquals($stockBefore - 2, $stockAfter);

        // 3. Duplicate webhook callback -> idempotent (no second stock deduction)
        $this->postJson('/api/v1/webhooks/midtrans', [
            'order_id' => $payment->gateway_order_id,
            'status_code' => '200',
            'gross_amount' => '31080.00',
            'signature_key' => $validSignature,
            'transaction_status' => 'settlement',
            'transaction_id' => 'MT-TX-123',
            'payment_type' => 'qris',
        ])->assertOk();

        $stockAfterDup = (float) Inventory::where('outlet_id', $sale->outlet_id)->where('product_id', $product->id)->firstOrFail()->quantity;
        $this->assertEquals($stockAfter, $stockAfterDup);

        // 4. Refund restocks items
        $this->actingAs($admin)->post("/sales/{$sale->id}/refund", [
            'amount' => $sale->grand_total,
            'reason' => 'Customer return',
            'restock_items' => true,
        ])->assertRedirect();

        $stockAfterRefund = (float) Inventory::where('outlet_id', $sale->outlet_id)->where('product_id', $product->id)->firstOrFail()->quantity;
        $this->assertEquals($stockBefore, $stockAfterRefund);

        // 5. Report page loads
        $this->actingAs($admin)->get('/reports')->assertOk();
    }
}
