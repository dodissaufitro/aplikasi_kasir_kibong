import { AppContent } from '@/components/app-content';
import { AppShell } from '@/components/app-shell';
import { AppSidebar } from '@/components/app-sidebar';
import { AppSidebarHeader } from '@/components/app-sidebar-header';
import { hasPermission } from '@/lib/format';
import { type BreadcrumbItem, type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { BarChart3, LayoutGrid, Package, Receipt, ShoppingCart } from 'lucide-react';

export default function AppSidebarLayout({ children, breadcrumbs = [] }: { children: React.ReactNode; breadcrumbs?: BreadcrumbItem[] }) {
    const { auth, pendingOrdersCount = 0 } = usePage<SharedData>().props;
    const currentPath = typeof window !== 'undefined' ? window.location.pathname : '';
    const isStaff = hasPermission(auth.permissions, 'dashboard.view');

    const mobileTabs = [
        { title: 'Dashboard', url: '/dashboard', icon: LayoutGrid, permission: 'dashboard.view', badge: 0 },
        { title: 'Kasir', url: '/pos', icon: ShoppingCart, permission: 'pos.access', badge: 0 },
        { title: 'Produk', url: '/products', icon: Package, permission: 'products.view', badge: 0 },
        { title: 'Penjualan', url: '/sales', icon: Receipt, permission: 'sales.view', badge: pendingOrdersCount },
        { title: 'Laporan', url: '/reports', icon: BarChart3, permission: 'reports.view', badge: 0 },
    ].filter((t) => hasPermission(auth.permissions, t.permission));

    return (
        <AppShell variant="sidebar">
            <AppSidebar />
            <AppContent variant="sidebar" className="min-w-0 overflow-x-hidden pb-20 md:pb-4">
                <AppSidebarHeader breadcrumbs={breadcrumbs} />
                {children}
            </AppContent>

            {/* Android Bottom Navigation for Super Admin / Staff */}
            {isStaff && mobileTabs.length > 0 && (
                <nav className="fixed right-0 bottom-0 left-0 z-40 flex items-center justify-around border-t border-slate-200 bg-white/95 py-1.5 shadow-lg backdrop-blur md:hidden dark:border-slate-800 dark:bg-slate-950/95">
                    {mobileTabs.map((tab) => {
                        const active = currentPath.startsWith(tab.url);
                        const Icon = tab.icon;
                        return (
                            <Link
                                key={tab.url}
                                href={tab.url}
                                className={`relative flex flex-col items-center gap-0.5 px-2 py-0.5 ${
                                    active
                                        ? 'text-indigo-600 dark:text-indigo-400'
                                        : 'text-slate-500 hover:text-indigo-600 dark:text-slate-400'
                                }`}
                            >
                                <div className="relative">
                                    <Icon className="h-5 w-5" />
                                    {tab.badge > 0 && (
                                        <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-bold text-white shadow-xs">
                                            {tab.badge > 99 ? '99+' : tab.badge}
                                        </span>
                                    )}
                                </div>
                                <span className="text-[10px] font-medium">{tab.title}</span>
                            </Link>
                        );
                    })}
                </nav>
            )}
        </AppShell>
    );
}
