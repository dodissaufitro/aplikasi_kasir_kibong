# User Manual — Kibong POS

## 1. Akun Demo Default
Password seluruh akun demo: `password`
- **Super Admin**: `superadmin@kibongpos.id`
- **Owner**: `owner@kibongpos.id`
- **Admin Toko**: `admintoko@kibongpos.id`
- **Manager**: `manager@kibongpos.id`
- **Kasir**: `kasir@kibongpos.id`
- **Gudang**: `gudang@kibongpos.id`

## 2. Alur Operasional Kasir
1. **Buka Shift**: Masuk ke menu **Shift Kasir**, masukkan modal awal kas, lalu klik **Buka Shift**.
2. **Transaksi POS**: Masuk ke menu **Kasir / POS**.
   - Tekan `F2` untuk fokus pencarian / scan barcode.
   - Pilih produk / varian, atur kuantitas, diskon, atau pilih pelanggan member.
   - Gunakan tombol **Hold [F8]** untuk menahan transaksi sementara.
   - Pilih metode pembayaran (Cash, QRIS, Debit/Credit Card, E-Wallet, VA, Transfer Bank, Midtrans Snap, atau Split Payment) lalu klik **Bayar [F9]**.
   - Cetak struk thermal **58mm** atau **80mm** dari modal transaksi berhasil.
3. **Tutup Shift**: Di akhir shift, masuk ke **Shift Kasir**, masukkan nominal kas aktual di laci, lalu klik **Tutup Shift** untuk melihat selisih kas.

## 3. Inventory & Pembelian
- **Stock In/Out/Opname & Transfer Cabang**: Menu **Inventory**. Semua perubahan tercatat pada Kartu Stok (`stock_movements`).
- **Pembelian & Supplier**: Menu **Pembelian** untuk membuat PO dan menerima barang (stok otomatis bertambah).

## 4. Laporan & Export
- Menu **Laporan** menyediakan ringkasan omzet, laba kotor, pajak, metode pembayaran, dan produk terlaris yang dapat difilter per periode & cabang serta di-export ke **Excel** dan **PDF**.
