import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Store } from 'lucide-react';

export default function Privacy() {
    return (
        <>
            <Head title="Kebijakan Privasi - Kibong POS" />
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
                            <CardTitle className="text-2xl">Kebijakan Privasi (Privacy Policy)</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4 text-sm leading-relaxed">
                            <p>
                                <strong>Kibong Retail Group</strong> menjaga kerahasiaan data pribadi pelanggan (nama, nomor telepon, email, dan riwayat transaksi). Data tersebut hanya digunakan untuk pemrosesan pesanan, penerbitan struk digital, layanan pelanggan, dan verifikasi pembayaran melalui mitra payment gateway <strong>iPaymu</strong>.
                            </p>
                            <p>
                                Kami tidak pernah menyimpan data sensitif kartu pembayaran maupun PIN pelanggan di server kami, dan seluruh komunikasi pembayaran dilakukan melalui koneksi terenkripsi HTTPS serta tanda tangan digital HMAC-SHA256.
                            </p>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </>
    );
}
