import { Breadcrumbs } from '@/components/breadcrumbs';
import { Badge } from '@/components/ui/badge';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { type BreadcrumbItem as BreadcrumbItemType, type SharedData } from '@/types';
import { usePage } from '@inertiajs/react';

export function AppSidebarHeader({ breadcrumbs = [] }: { breadcrumbs?: BreadcrumbItemType[] }) {
    const { auth } = usePage<SharedData>().props;

    return (
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-2 border-b bg-indigo-600 px-3 text-white shadow-xs transition-[width,height] ease-linear md:h-16 md:bg-background md:px-6 md:text-foreground md:shadow-none dark:border-slate-800">
            <div className="flex min-w-0 items-center gap-2">
                <SidebarTrigger className="-ml-1 text-white hover:bg-white/15 md:text-foreground md:hover:bg-accent" />
                <div className="truncate text-sm font-semibold md:hidden">
                    {breadcrumbs[breadcrumbs.length - 1]?.title ?? 'Kibong POS'}
                </div>
                <div className="hidden md:block">
                    <Breadcrumbs breadcrumbs={breadcrumbs} />
                </div>
            </div>

            {auth.activeOutlet && (
                <Badge
                    variant="secondary"
                    className="max-w-[160px] truncate bg-white/20 text-[10px] text-white hover:bg-white/20 md:bg-secondary md:text-secondary-foreground"
                >
                    {auth.activeOutlet.name}
                </Badge>
            )}
        </header>
    );
}
