<?php

namespace Tests\Feature\Pos;

use App\Models\Inventory;
use App\Models\Outlet;
use App\Models\Product;
use App\Models\User;
use Database\Seeders\PosDemoSeeder;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ProductAndInventoryTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleAndPermissionSeeder::class);
        $this->seed(PosDemoSeeder::class);
    }

    public function test_admin_can_create_product_and_generate_barcode(): void
    {
        Storage::fake('public');
        $admin = User::where('email', 'superadmin@kibongpos.id')->firstOrFail();

        $this->actingAs($admin)->post('/products', [
            'sku' => 'SKU-TEST-99',
            'name' => 'Teh Tarik Spesial',
            'unit_name' => 'cup',
            'cost_price' => 8000,
            'selling_price' => 18000,
            'discount_type' => 'none',
            'tax_rate' => 11,
            'initial_stock' => 25,
            'is_active' => true,
            'image' => UploadedFile::fake()->image('martabak.jpg'),
        ])->assertRedirect();

        $product = Product::where('sku', 'SKU-TEST-99')->firstOrFail();
        $this->assertNotNull($product->image_path);
        Storage::disk('public')->assertExists(str_replace('/storage/', '', $product->image_path));

        $this->actingAs($admin)
            ->get("/products/{$product->id}/barcode")
            ->assertOk()
            ->assertHeader('Content-Type', 'image/svg+xml');
    }

    public function test_inventory_adjustment_and_transfer_records_stock_movements(): void
    {
        $admin = User::where('email', 'superadmin@kibongpos.id')->firstOrFail();
        $product = Product::firstOrFail();
        $outlets = Outlet::all();
        $fromOutlet = $outlets[0];
        $toOutlet = $outlets[1];

        $before = (float) Inventory::where('outlet_id', $fromOutlet->id)->where('product_id', $product->id)->firstOrFail()->quantity;

        $this->actingAs($admin)
            ->withSession(['active_outlet_id' => $fromOutlet->id])
            ->post('/inventory/adjust', [
                'product_id' => $product->id,
                'type' => 'in',
                'quantity' => 15,
                'notes' => 'Restock test',
            ])->assertRedirect();

        $afterIn = (float) Inventory::where('outlet_id', $fromOutlet->id)->where('product_id', $product->id)->firstOrFail()->quantity;
        $this->assertEquals($before + 15, $afterIn);

        $this->actingAs($admin)
            ->withSession(['active_outlet_id' => $fromOutlet->id])
            ->post('/inventory/transfer', [
                'to_outlet_id' => $toOutlet->id,
                'product_id' => $product->id,
                'qty' => 10,
                'notes' => 'Transfer test',
            ])->assertRedirect();

        $afterTransfer = (float) Inventory::where('outlet_id', $fromOutlet->id)->where('product_id', $product->id)->firstOrFail()->quantity;
        $this->assertEquals($afterIn - 10, $afterTransfer);
    }
}
