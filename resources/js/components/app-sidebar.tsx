import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { hasPermission } from '@/lib/format';
import { type NavItem, type SharedData } from '@/types';
import { Link, router, usePage } from '@inertiajs/react';
import {
    BarChart3,
    Boxes,
    Clock,
    FolderTree,
    LayoutGrid,
    Package,
    Receipt,
    ShoppingBag,
    ShoppingCart,
    Store,
    Tag,
    Users,
    UserCog,
} from 'lucide-react';
import AppLogo from './app-logo';

const allNavItems: NavItem[] = [
    { title: 'Dashboard', url: '/dashboard', icon: LayoutGrid, permission: 'dashboard.view' },
    { title: 'Kasir / POS', url: '/pos', icon: ShoppingCart, permission: 'pos.access' },
    { title: 'Shift Kasir', url: '/shifts', icon: Clock, permission: 'shift.open' },
    { title: 'Kategori', url: '/categories', icon: FolderTree, permission: 'products.view' },
    { title: 'Produk', url: '/products', icon: Package, permission: 'products.view' },
    { title: 'Inventory', url: '/inventory', icon: Boxes, permission: 'inventory.view' },
    { title: 'Pembelian', url: '/purchases', icon: ShoppingBag, permission: 'purchases.view' },
    { title: 'Penjualan', url: '/sales', icon: Receipt, permission: 'sales.view' },
    { title: 'Pesanan Pelanggan', url: '/sales?type=customer_order', icon: ShoppingBag, permission: 'sales.view' },
    { title: 'Pelanggan', url: '/customers', icon: Users, permission: 'customers.manage' },
    { title: 'Promo & Voucher', url: '/promotions', icon: Tag, permission: 'promotions.manage' },
    { title: 'Laporan', url: '/reports', icon: BarChart3, permission: 'reports.view' },
    { title: 'Cabang / Outlet', url: '/outlets', icon: Store, permission: 'outlets.manage' },
    { title: 'Pengguna & Role', url: '/users', icon: UserCog, permission: 'users.manage' },
];

export function AppSidebar() {
    const { auth, pendingOrdersCount = 0 } = usePage<SharedData>().props;
    const navItems = allNavItems
        .filter((item) => hasPermission(auth.permissions, item.permission))
        .map((item) =>
            item.url === '/sales' || item.url === '/sales?type=customer_order'
                ? { ...item, badge: pendingOrdersCount }
                : item,
        );

    const handleOutletSwitch = (outletId: string) => {
        router.post('/outlets/switch', { outlet_id: Number(outletId) }, { preserveScroll: true });
    };

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href="/dashboard" prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>

                {auth.outlets && auth.outlets.length > 0 && (
                    <div className="px-2 pt-1 group-data-[collapsible=icon]:hidden">
                        <Select
                            value={auth.activeOutlet ? String(auth.activeOutlet.id) : undefined}
                            onValueChange={handleOutletSwitch}
                        >
                            <SelectTrigger className="h-8 text-xs border-indigo-200 dark:border-slate-700">
                                <SelectValue placeholder="Pilih Cabang" />
                            </SelectTrigger>
                            <SelectContent>
                                {auth.outlets.map((outlet) => (
                                    <SelectItem key={outlet.id} value={String(outlet.id)}>
                                        {outlet.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                )}
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={navItems} />
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
