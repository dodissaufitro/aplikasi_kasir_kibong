<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class RoleAndPermissionSeeder extends Seeder
{
    public function run(): void
    {
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        $permissions = [
            // Dashboard
            'dashboard.view',
            // POS & Shifts
            'pos.access',
            'pos.discount',
            'pos.hold',
            'shift.open',
            'shift.close',
            'shift.cash_movement',
            // Sales & Refunds
            'sales.view',
            'sales.void',
            'sales.refund',
            'sales.reprint',
            // Products & Master Data
            'products.view',
            'products.create',
            'products.edit',
            'products.delete',
            'products.import_export',
            // Inventory
            'inventory.view',
            'inventory.adjust',
            'inventory.opname',
            'inventory.transfer',
            // Purchases
            'purchases.view',
            'purchases.create',
            'purchases.receive',
            'purchases.pay',
            // Customers & Promos
            'customers.manage',
            'promotions.manage',
            // Reports
            'reports.view',
            'reports.export',
            // Multi-Outlet & Users
            'outlets.manage',
            'users.manage',
            'settings.manage',
            'audit_logs.view',
            // Customer
            'customer.order',
        ];

        foreach ($permissions as $permission) {
            Permission::firstOrCreate(['name' => $permission, 'guard_name' => 'web']);
        }

        $rolePermissions = [
            'Super Admin' => $permissions,
            'Owner' => $permissions,
            'Admin Toko' => [
                'dashboard.view', 'pos.access', 'pos.discount', 'pos.hold',
                'shift.open', 'shift.close', 'shift.cash_movement',
                'sales.view', 'sales.void', 'sales.refund', 'sales.reprint',
                'products.view', 'products.create', 'products.edit', 'products.import_export',
                'inventory.view', 'inventory.adjust', 'inventory.opname', 'inventory.transfer',
                'purchases.view', 'purchases.create', 'purchases.receive', 'purchases.pay',
                'customers.manage', 'promotions.manage', 'reports.view', 'reports.export',
                'users.manage', 'settings.manage',
            ],
            'Manager' => [
                'dashboard.view', 'pos.access', 'pos.discount', 'pos.hold',
                'shift.open', 'shift.close', 'shift.cash_movement',
                'sales.view', 'sales.void', 'sales.refund', 'sales.reprint',
                'products.view', 'products.create', 'products.edit',
                'inventory.view', 'inventory.adjust', 'inventory.opname', 'inventory.transfer',
                'purchases.view', 'purchases.create', 'purchases.receive',
                'customers.manage', 'promotions.manage', 'reports.view', 'reports.export',
            ],
            'Kasir' => [
                'dashboard.view', 'pos.access', 'pos.hold',
                'shift.open', 'shift.close', 'shift.cash_movement',
                'sales.view', 'sales.reprint', 'products.view', 'customers.manage',
            ],
            'Gudang' => [
                'dashboard.view', 'products.view', 'products.create', 'products.edit',
                'inventory.view', 'inventory.adjust', 'inventory.opname', 'inventory.transfer',
                'purchases.view', 'purchases.create', 'purchases.receive',
            ],
            'Pelanggan' => [
                'customer.order',
            ],
        ];

        foreach ($rolePermissions as $roleName => $perms) {
            $role = Role::firstOrCreate(['name' => $roleName, 'guard_name' => 'web']);
            $role->syncPermissions($perms);
        }
    }
}
