import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Store } from 'lucide-react';

export default function Refund() {
    return (
        <>
            <Head title="Kebijakan Pengembalian Dana - Kibong POS" />
            <div className="min-h-screen bg-slate-50 py-10 px-4 text-slate-800 dark:bg-slate-950 dark:text-slate-200">
                <div className="mx-auto max-w-3xl space-y-6">
                    <div className="flex items-center justify-between">
                        <Link href="/" className="flex items-center gap-2 font-bold text-indigo-600 dark:text-indigo-400">
                            <Store className="h-5 w-5" />
                            <span>Kibong POS</span>
                        </Link>
                        <Button asChild variant="outline" size="sm">
                            <Link href="/"><ArrowLeft className="mr-1.5 h-4 w-4" /> Kembali ke Toko</Link>
                        </Button>
                    </div>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-2xl">Kebijakan Pengembalian Dana & Retur</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4 text-sm leading-relaxed">
                            <p>
                                1. Pengajuan retur atau pengembalian dana (refund) dapat dilakukan maksimal <strong>1x24 jam</strong> setelah transaksi apabila produk yang diterima rusak, cacat produksi, atau tidak sesuai pesanan, dengan menyertakan nomor invoice/struk pembelian.
                            </p>
                            <p>
                                2. Pengembalian dana untuk transaksi tunai dilakukan langsung di kasir cabang terkait. Untuk transaksi non-tunai (iPaymu), proses refund akan diteruskan ke rekening atau saldo pelanggan dalam 3–7 hari kerja setelah verifikasi disetujui.
                            </p>
                            <p>
                                3. Hubungi layanan pelanggan kami melalui email <strong>admin@kibongpos.id</strong> atau telepon <strong>021-5550101</strong>.
                            </p>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </>
    );
}
