<?php

namespace Tests\Feature\Pos;

use App\Models\Product;
use App\Models\User;
use Database\Seeders\PosDemoSeeder;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CustomerCheckoutTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleAndPermissionSeeder::class);
        $this->seed(PosDemoSeeder::class);
    }

    public function test_guest_cannot_checkout_without_login_and_registered_user_can_checkout(): void
    {
        $product = Product::where('sku', 'SKU-002')->firstOrFail();

        // Guest must login/register first -> 401
        $this->postJson('/customer-checkout', [
            'payment_method' => 'cash',
            'items' => [['product_id' => $product->id, 'qty' => 1]],
        ])->assertUnauthorized();

        // Register a new customer
        $this->post('/register', [
            'name' => 'Andi Pelanggan',
            'email' => 'andi@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
        ])->assertRedirect(route('home', absolute: false));

        $user = User::where('email', 'andi@example.com')->firstOrFail();
        $this->assertTrue($user->hasRole('Pelanggan'));

        $res = $this->actingAs($user)->postJson('/customer-checkout', [
            'customer_name' => 'Andi Pelanggan',
            'customer_phone' => '08123456789',
            'payment_method' => 'cash',
            'items' => [
                ['product_id' => $product->id, 'qty' => 2],
            ],
        ]);

        $res->assertCreated()
            ->assertJsonPath('sale.status', 'pending')
            ->assertJsonPath('sale.payment_status', 'unpaid');

        // User sees their own order and can search it
        $this->actingAs($user)
            ->get('/my-orders?search='.urlencode($product->name))
            ->assertOk()
            ->assertSee($res->json('sale.invoice_number'));

        // Another registered user does NOT see Andi's order
        $this->post('/logout');
        $this->post('/register', [
            'name' => 'Budi Lain',
            'email' => 'budi.lain@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
        ])->assertRedirect(route('home', absolute: false));

        $this->get('/my-orders')
            ->assertOk()
            ->assertDontSee($res->json('sale.invoice_number'));
    }
}
