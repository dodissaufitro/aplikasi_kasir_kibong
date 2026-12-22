import { Link } from '@inertiajs/react';
import { ArrowLeft, ShieldCheck, ShoppingCart, Store } from 'lucide-react';
import { type PropsWithChildren } from 'react';

interface AuthLayoutProps {
    name?: string;
    title?: string;
    description?: string;
}

export default function AuthSimpleLayout({ children, title, description }: PropsWithChildren<AuthLayoutProps>) {
    return (
        <div className="grid min-h-svh bg-slate-50 lg:grid-cols-2 dark:bg-slate-950">
            {/* Desktop Left Branding Panel */}
            <div className="relative hidden flex-col justify-between bg-gradient-to-br from-indigo-600 via-indigo-700 to-blue-700 p-10 text-white lg:flex">
                <div className="flex items-center justify-between">
                    <Link href={route('home')} className="flex items-center gap-2.5 text-lg font-bold tracking-tight">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 shadow-inner backdrop-blur">
                            <Store className="h-5 w-5 text-white" />
                        </div>
                        <span>Kibong POS</span>
                    </Link>
                    <Link
                        href={route('home')}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-white/90 transition hover:bg-white/20"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Katalog Produk
                    </Link>
                </div>

                <div className="max-w-md space-y-5">
                    <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-medium backdrop-blur">
                        <ShoppingCart className="h-3.5 w-3.5" />
                        <span>Sistem Kasir & Order Online</span>
                    </div>
                    <h2 className="text-3xl font-extrabold leading-tight">
                        Pesan Martabak & Kelola Transaksi Lebih Cepat dalam Satu Platform.
                    </h2>
                    <p className="text-sm leading-relaxed text-indigo-100/90">
                        Mendukung pembayaran instan QRIS iPaymu, Virtual Account, kontrol shift kasir, kartu stok real-time, dan laporan penjualan otomatis.
                    </p>
                </div>

                <div className="flex items-center gap-2 text-xs text-indigo-100/80">
                    <ShieldCheck className="h-4 w-4" />
                    <span>Dilindungi Enkripsi Sesi & Role-Based Access Control</span>
                </div>
            </div>

            {/* Right / Mobile Container */}
            <div className="flex flex-col">
                {/* Mobile Android-Style Gradient Header */}
                <div className="bg-gradient-to-br from-indigo-600 via-indigo-600 to-blue-600 px-5 pt-6 pb-12 text-white lg:hidden">
                    <div className="mb-4 flex items-center justify-between">
                        <Link href={route('home')} className="flex items-center gap-2 font-bold">
                            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20 backdrop-blur">
                                <Store className="h-4 w-4" />
                            </div>
                            <span className="text-base">Kibong POS</span>
                        </Link>
                        <Link
                            href={route('home')}
                            className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-xs font-medium"
                        >
                            <ArrowLeft className="h-3 w-3" />
                            Katalog
                        </Link>
                    </div>
                    <h1 className="text-xl font-bold tracking-tight">{title}</h1>
                    <p className="mt-1 text-xs text-indigo-100">{description}</p>
                </div>

                {/* Form Card Area */}
                <div className="-mt-6 flex flex-1 flex-col items-center justify-start rounded-t-3xl bg-slate-50 px-4 pt-6 pb-10 lg:mt-0 lg:justify-center lg:rounded-none lg:p-10 dark:bg-slate-950">
                    <div className="w-full max-w-sm space-y-5">
                        <div className="hidden space-y-1.5 lg:block">
                            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
                            <p className="text-sm text-muted-foreground">{description}</p>
                        </div>

                        <div className="rounded-2xl border border-slate-200/80 bg-card p-5 shadow-sm sm:p-6 dark:border-slate-800">
                            {children}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
