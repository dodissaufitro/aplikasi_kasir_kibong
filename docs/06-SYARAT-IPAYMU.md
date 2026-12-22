# Syarat Pendaftaran & Integrasi Merchant iPaymu

Dokumen ini merangkum seluruh persyaratan legalitas, website, dan konfigurasi teknis untuk aktivasi **iPaymu Payment Gateway** pada **Kibong POS**.

## 1. Syarat Dokumen Legalitas & Identitas

### A. Merchant Personal (Perorangan / UMKM)
- **KTP** pemilik usaha yang masih berlaku.
- **Swafoto (Selfie)** memegang KTP dengan jelas.
- **NPWP** pribadi (atau NIK yang sudah dipadankan dengan NPWP).
- **Rekening Bank atas nama pribadi (sesuai KTP)**: foto halaman depan buku rekening atau screenshot mobile/internet banking yang menampilkan nama & nomor rekening.
- **Legalitas Usaha (Opsional)**: NIB / SIUP jika tersedia.

### B. Merchant Corporate (Badan Usaha PT / CV)
- **KTP** Direktur / Penanggung Jawab & **Swafoto** dengan KTP.
- **NPWP Badan Usaha** (PT/CV).
- **Rekening Bank atas nama Badan Usaha** (jika memakai rekening PIC/Direktur, namanya wajib tercantum di Akta Perusahaan).
- **Dokumen Legalitas**: Akta Pendirian & Perubahan (beserta SK Kemenkumham), NIB, atau SIUP/TDP.

## 2. Syarat Website / Aplikasi (Wajib Lolos Verifikasi Tim iPaymu)
1. **Minimal 5 Produk Aktif**: Website sudah menampilkan minimal 5 produk nyata beserta harga dan gambar (saat ini Kibong POS sudah memiliki 6 produk aktif di katalog `/`).
2. **Alur Checkout Berfungsi**: Pelanggan dapat memilih produk hingga halaman pemilihan metode pembayaran iPaymu (`/customer-checkout` & `/pos`).
3. **Halaman Legalitas Publik (Sudah Disediakan)**:
   - `/syarat-ketentuan` — Memuat Ketentuan Umum, Identitas Usaha (Nama, Alamat, Email, Telepon), Deskripsi Produk, Hak & Kewajiban Pengguna, serta Harga & Pembayaran.
   - `/kebijakan-privasi` — Kebijakan privasi & keamanan data pelanggan.
   - `/kebijakan-refund` — Kebijakan pengembalian barang & dana.

## 3. Konfigurasi Teknis iPaymu di `.env`
Dapatkan **VA** dan **API Key** dari Dashboard iPaymu (Sandbox: `https://sandbox.ipaymu.com` | Production: `https://my.ipaymu.com`) pada menu **Integration**:

```env
IPAYMU_VA=1179000899xxxxxx
IPAYMU_API_KEY=SANDBOX-XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX
IPAYMU_IS_PRODUCTION=false
```
*(Ubah `IPAYMU_IS_PRODUCTION=true` dan gunakan VA & API Key Live saat siap production).*

## 4. URL Callback / Webhook iPaymu
- **Notify URL (Webhook)**: `https://domainanda.com/api/v1/webhooks/ipaymu`
- **Return URL**: `https://domainanda.com/?payment_status=success`
- **Cancel URL**: `https://domainanda.com/?payment_status=cancelled`
