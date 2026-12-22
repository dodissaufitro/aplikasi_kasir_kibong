<?php

namespace Tests\Feature\Pos;

use App\Models\Inventory;
use App\Models\Payment;
use App\Models\Product;
use App\Models\Sale;
use App\Services\IpaymuService;
use Database\Seeders\PosDemoSeeder;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class IpaymuWebhookTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleAndPermissionSeeder::class);
        $this->seed(PosDemoSeeder::class);
    }

    public function test_ipaymu_customer_checkout_webhook_idempotency_and_legal_pages(): void
    {
        // Legal pages required by iPaymu must be publicly accessible
        $this->get('/syarat-ketentuan')->assertOk();
        $this->get('/kebijakan-privasi')->assertOk();
        $this->get('/kebijakan-refund')->assertOk();

        // Verify HMAC-SHA256 signature generator
        config()->set('ipaymu.va', '1179000899123456');
        config()->set('ipaymu.api_key', 'SANDBOX-TEST-KEY');
        $service = app(IpaymuService::class);
        $sig = $service->generateSignature('POST', ['referenceId' => 'TEST-1']);
        $this->assertNotEmpty($sig);

        // Clear VA briefly so offline test skips live HTTP call to sandbox.ipaymu.com
        config()->set('ipaymu.va', '');

        $customerUser = \App\Models\User::factory()->create();
        $customerUser->assignRole('Pelanggan');

        $product = Product::where('sku', 'SKU-002')->firstOrFail();
        $res = $this->actingAs($customerUser)->postJson('/customer-checkout', [
            'customer_name' => 'Budi iPaymu',
            'customer_phone' => '081299988877',
            'payment_method' => 'ipaymu',
            'items' => [['product_id' => $product->id, 'qty' => 3]],
        ]);

        $res->assertCreated()
            ->assertJsonPath('sale.status', 'pending')
            ->assertJsonPath('sale.payment_status', 'pending');

        $sale = Sale::findOrFail($res->json('sale.id'));
        $payment = Payment::where('sale_id', $sale->id)->firstOrFail();
        $this->assertEquals('ipaymu', $payment->provider);

        $stockBefore = (float) Inventory::where('outlet_id', $sale->outlet_id)->where('product_id', $product->id)->firstOrFail()->quantity;

        // Simulate iPaymu notifyUrl callback
        $this->postJson('/api/v1/webhooks/ipaymu', [
            'reference_id' => $payment->gateway_order_id,
            'trx_id' => 'IPM-TRX-9988',
            'status' => 'berhasil',
            'status_code' => '1',
            'channel' => 'qris',
        ])->assertOk();

        $sale->refresh();
        $payment->refresh();
        $this->assertEquals('completed', $sale->status);
        $this->assertEquals('paid', $sale->payment_status);
        $this->assertEquals('paid', $payment->status);

        $stockAfter = (float) Inventory::where('outlet_id', $sale->outlet_id)->where('product_id', $product->id)->firstOrFail()->quantity;
        $this->assertEquals($stockBefore - 3, $stockAfter);

        // Duplicate callback -> idempotent
        $this->postJson('/api/v1/webhooks/ipaymu', [
            'reference_id' => $payment->gateway_order_id,
            'trx_id' => 'IPM-TRX-9988',
            'status' => 'berhasil',
            'status_code' => '1',
            'channel' => 'qris',
        ])->assertOk();

        $stockAfterDup = (float) Inventory::where('outlet_id', $sale->outlet_id)->where('product_id', $product->id)->firstOrFail()->quantity;
        $this->assertEquals($stockAfter, $stockAfterDup);
    }
}
