import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Store } from 'lucide-react';

export default function Terms() {
    return (
        <>
            <Head title="Syarat & Ketentuan - Kibong POS" />
            <div className="min-h-screen bg-slate-50 py-10 px-4 text-slate-800 dark:bg-slate-950 dark:text-slate-200">
                <div className="mx-auto max-w-3xl space-y-6">
                    <div className="flex items-center justify-between">
                        <Link href="/" className="flex items-center gap-2 font-bold text-indigo-600 dark:text-indigo-400">
                            <Store className="h-5 w-5" />
                            <span>Kibong POS</span>
                        </Link>
                        <Button asChild variant="outline" size="sm">
                            <Link href="/">
                                <ArrowLeft className="mr-1.5 h-4 w-4" /> Kembali ke Toko
                            </Link>
                        </Button>
                    </div>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-2xl">Syarat dan Ketentuan (Terms & Conditions)</CardTitle>
                            <p className="text-xs text-muted-foreground">Terakhir diperbarui: 20 Desember 2026</p>
                        </CardHeader>
                        <CardContent className="space-y-5 text-sm leading-relaxed">
                            <section className="space-y-1.5">
                                <h2 className="font-bold text-base">1. Ketentuan Umum</h2>
                                <p>
                                    Dengan mengakses, memesan, atau melakukan transaksi melalui platform <strong>Kibong Mart / Kibong POS</strong>, pelanggan dianggap telah membaca, memahami, dan menyetujui seluruh syarat dan ketentuan yang berlaku.
                                </p>
                            </section>

                            <section className="space-y-1.5">
                                <h2 className="font-bold text-base">2. Informasi Perusahaan / Usaha</h2>
                                <ul className="list-disc pl-5 space-y-1">
                                    <li><strong>Nama Usaha:</strong> Kibong Retail Group (Kibong Mart)</li>
                                    <li><strong>Alamat Operasional:</strong> Jl. MH Thamrin No. 10, Jakarta Pusat, Indonesia</li>
                                    <li><strong>Email Resmi:</strong> admin@kibongpos.id</li>
                                    <li><strong>Telepon / WhatsApp:</strong> 021-5550101</li>
                                </ul>
                            </section>

                            <section className="space-y-1.5">
                                <h2 className="font-bold text-base">3. Deskripsi Produk dan Layanan</h2>
                                <p>
                                    Kami menyediakan produk retail, minuman, makanan ringan, serta kebutuhan pokok (sembako) secara langsung maupun pemesanan online. Ketersediaan stok dan harga produk ditampilkan secara real-time sesuai cabang toko aktif.
                                </p>
                            </section>

                            <section className="space-y-1.5">
                                <h2 className="font-bold text-base">4. Hak dan Kewajiban Pengguna</h2>
                                <p>
                                    Pelanggan wajib memberikan data transaksi yang benar dan sah. Segala bentuk penyalahgunaan sistem, transaksi fiktif, penipuan, pencucian uang (money laundering), atau aktivitas ilegal lainnya dilarang keras dan akan diproses sesuai hukum yang berlaku di Republik Indonesia.
                                </p>
                            </section>

                            <section className="space-y-1.5">
                                <h2 className="font-bold text-base">5. Harga, Pembayaran (iPaymu), dan Pengembalian Dana</h2>
                                <p>
                                    Seluruh harga tercantum dalam mata uang Rupiah (IDR). Pembayaran digital diproses secara aman melalui payment gateway resmi <strong>iPaymu</strong> (QRIS, Virtual Account, E-Wallet, Transfer Bank, dan Gerai Retail). Prosedur pembatalan dan pengembalian dana diatur pada halaman{' '}
                                    <Link href="/kebijakan-refund" className="text-indigo-600 underline">Kebijakan Pengembalian Dana</Link>.
                                </p>
                            </section>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </>
    );
}
