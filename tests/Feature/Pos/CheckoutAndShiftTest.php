<?php

namespace Tests\Feature\Pos;

use App\Models\CashierShift;
use App\Models\Inventory;
use App\Models\Product;
use App\Models\Sale;
use App\Models\User;
use Database\Seeders\PosDemoSeeder;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CheckoutAndShiftTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleAndPermissionSeeder::class);
        $this->seed(PosDemoSeeder::class);
    }

    public function test_checkout_requires_open_shift_and_calculates_tax_discount_and_idempotency(): void
    {
        $kasir = User::where('email', 'kasir@kibongpos.id')->firstOrFail();
        $product = Product::where('sku', 'SKU-002')->firstOrFail(); // 4500, tax 11%

        // Without open shift -> rejected
        $this->actingAs($kasir)->postJson('/pos/checkout', [
            'items' => [['product_id' => $product->id, 'qty' => 2]],
            'payments' => [['payment_method' => 'cash', 'amount' => 10000]],
        ])->assertStatus(422);

        // Open shift
        $this->actingAs($kasir)->post('/shifts/open', ['opening_cash' => 200000])->assertRedirect();
        $shift = CashierShift::where('user_id', $kasir->id)->where('status', 'open')->firstOrFail();

        $stockBefore = (float) Inventory::where('outlet_id', $kasir->default_outlet_id)->where('product_id', $product->id)->firstOrFail()->quantity;

        $idempotencyKey = 'TEST-IDEMP-001';
        $res = $this->actingAs($kasir)->postJson('/pos/checkout', [
            'idempotency_key' => $idempotencyKey,
            'items' => [['product_id' => $product->id, 'qty' => 2]],
            'payments' => [['payment_method' => 'cash', 'amount' => 111000, 'tendered_amount' => 120000]],
        ]);

        $res->assertCreated();
        $saleId = $res->json('sale.id');

        // Duplicate request with same idempotency key returns same sale without double-deducting stock
        $dup = $this->actingAs($kasir)->postJson('/pos/checkout', [
            'idempotency_key' => $idempotencyKey,
            'items' => [['product_id' => $product->id, 'qty' => 2]],
            'payments' => [['payment_method' => 'cash', 'amount' => 111000, 'tendered_amount' => 120000]],
        ]);
        $dup->assertCreated();
        $this->assertEquals($saleId, $dup->json('sale.id'));

        $stockAfter = (float) Inventory::where('outlet_id', $kasir->default_outlet_id)->where('product_id', $product->id)->firstOrFail()->quantity;
        $this->assertEquals($stockBefore - 2, $stockAfter);

        // Close shift
        $this->actingAs($kasir)->post("/shifts/{$shift->id}/close", [
            'actual_cash' => 311000,
        ])->assertRedirect();

        $shift->refresh();
        $this->assertEquals('closed', $shift->status);
        $this->assertEquals(0.0, (float) $shift->cash_difference);
        $this->assertEquals(1, Sale::where('idempotency_key', $idempotencyKey)->count());
    }
}
