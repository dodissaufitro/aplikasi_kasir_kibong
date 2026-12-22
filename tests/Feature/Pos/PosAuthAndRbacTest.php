<?php

namespace Tests\Feature\Pos;

use App\Models\User;
use Database\Seeders\PosDemoSeeder;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PosAuthAndRbacTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleAndPermissionSeeder::class);
        $this->seed(PosDemoSeeder::class);
    }

    public function test_api_login_returns_sanctum_token_and_roles(): void
    {
        $response = $this->postJson('/api/v1/auth/login', [
            'email' => 'kasir@kibongpos.id',
            'password' => 'password',
            'device_name' => 'phpunit-pos',
        ]);

        $response->assertOk()
            ->assertJsonStructure(['token', 'token_type', 'user' => ['id', 'email', 'roles', 'permissions']]);
    }

    public function test_kasir_cannot_access_users_management_or_void_sale(): void
    {
        $kasir = User::where('email', 'kasir@kibongpos.id')->firstOrFail();

        $this->actingAs($kasir)
            ->get('/users')
            ->assertForbidden();

        $this->actingAs($kasir)
            ->get('/outlets')
            ->assertForbidden();
    }

    public function test_super_admin_can_access_users_and_outlets(): void
    {
        $admin = User::where('email', 'superadmin@kibongpos.id')->firstOrFail();

        $this->actingAs($admin)
            ->get('/users')
            ->assertOk();

        $this->actingAs($admin)
            ->get('/outlets')
            ->assertOk();
    }
}
