import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useInitials } from '@/hooks/use-initials';
import { cn } from '@/lib/utils';
import { type NavItem, type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { KeyRound, LogOut, Palette, Store, User } from 'lucide-react';

const sidebarNavItems: NavItem[] = [
    { title: 'Profil', url: '/settings/profile', icon: User },
    { title: 'Password', url: '/settings/password', icon: KeyRound },
    { title: 'Tampilan', url: '/settings/appearance', icon: Palette },
];

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
    const { auth } = usePage<SharedData>().props;
    const getInitials = useInitials();
    const currentPath = typeof window !== 'undefined' ? window.location.pathname : '';

    return (
        <div className="mx-auto w-full max-w-4xl min-w-0 px-3 py-4 sm:px-6 sm:py-6 space-y-4">
            {/* Account Header Card */}
            <Card className="overflow-hidden border-slate-200/80 shadow-sm dark:border-slate-800">
                <div className="bg-gradient-to-r from-indigo-600 via-indigo-500 to-blue-600 px-4 py-4 text-white sm:px-6">
                    <div className="flex items-center gap-3.5">
                        <Avatar className="h-14 w-14 shrink-0 border-2 border-white/80 shadow-sm">
                            <AvatarFallback className="bg-white/20 text-base font-bold text-white backdrop-blur">
                                {getInitials(auth.user.name)}
                            </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <h1 className="truncate text-base font-bold sm:text-lg">{auth.user.name}</h1>
                                <Badge className="bg-white/20 text-[10px] text-white hover:bg-white/20">
                                    {auth.roles?.[0] ?? 'Pengguna'}
                                </Badge>
                            </div>
                            <p className="truncate text-xs text-indigo-100">
                                {auth.user.email}
                                {auth.user.phone ? ` · ${auth.user.phone}` : ''}
                            </p>
                        </div>
                    </div>
                </div>

                <CardContent className="flex flex-wrap items-center justify-between gap-2 bg-card px-4 py-3 sm:px-6">
                    <Button asChild size="sm" variant="outline" className="h-8 flex-1 sm:flex-none text-xs">
                        <Link href="/">
                            <Store className="mr-1.5 h-3.5 w-3.5 text-indigo-600" />
                            Kembali ke Toko
                        </Link>
                    </Button>
                    <Button asChild size="sm" variant="destructive" className="h-8 flex-1 sm:flex-none text-xs">
                        <Link href="/logout" method="post" as="button">
                            <LogOut className="mr-1.5 h-3.5 w-3.5" />
                            Keluar
                        </Link>
                    </Button>
                </CardContent>
            </Card>

            <div className="flex flex-col gap-4 lg:flex-row lg:gap-6">
                {/* 3-Column Equal Tabs on Mobile / Vertical Sidebar on Desktop */}
                <aside className="w-full lg:w-52 shrink-0">
                    <nav className="grid grid-cols-3 gap-1.5 lg:flex lg:flex-col lg:space-y-1">
                        {sidebarNavItems.map((item) => {
                            const Icon = item.icon;
                            const active = currentPath === item.url;
                            return (
                                <Button
                                    key={item.url}
                                    size="sm"
                                    variant={active ? 'default' : 'outline'}
                                    asChild
                                    className={cn(
                                        'h-9 justify-center rounded-xl px-2 text-xs lg:w-full lg:justify-start lg:px-3',
                                        active
                                            ? 'bg-indigo-600 text-white hover:bg-indigo-700 border-indigo-600'
                                            : 'border-slate-200 dark:border-slate-800',
                                    )}
                                >
                                    <Link href={item.url} prefetch>
                                        {Icon && <Icon className="mr-1.5 h-3.5 w-3.5 shrink-0" />}
                                        <span className="truncate">{item.title}</span>
                                    </Link>
                                </Button>
                            );
                        })}
                    </nav>
                </aside>

                <div className="min-w-0 flex-1">
                    <Card className="border-slate-200/80 shadow-sm dark:border-slate-800">
                        <CardContent className="p-4 sm:p-6">{children}</CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
