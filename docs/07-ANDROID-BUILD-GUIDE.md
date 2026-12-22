# Panduan Versi Android — Kibong POS

Aplikasi **Kibong POS** tersedia dalam dua mode Android:

## 1. Mode PWA (Install Langsung dari Chrome Android)
Sudah terkonfigurasi otomatis melalui [manifest.webmanifest](file:///C:/laragon/www/aplikasi_kasir_kibong/public/manifest.webmanifest) dan [sw.js](file:///C:/laragon/www/aplikasi_kasir_kibong/public/sw.js):
1. Buka URL aplikasi di Google Chrome Android.
2. Ketuk menu titik tiga (⋮) -> **Tambahkan ke Layar Utama / Install App**.
3. Aplikasi berjalan full-screen (`standalone`) dengan ikon **Kibong POS**.

## 2. Mode Native Android Studio (`.apk`)
Project Android Studio (Kotlin) sudah tersedia di folder `android-app/`:
1. Buka **Android Studio** -> **Open** -> pilih folder `c:\laragon\www\aplikasi_kasir_kibong\android-app`.
2. Jika menjalankan di **Android Emulator**, pastikan server Laravel berjalan di port `8000` (`php artisan serve --host=0.0.0.0 --port=8000`). Emulator otomatis mengakses `http://10.0.2.2:8000/`.
3. Jika menjalankan di **HP Android fisik** (USB / WiFi yang sama), ubah `appUrl` di `MainActivity.kt` ke IP LAN komputer Anda (misal `http://192.168.1.10:8000/`) atau domain production HTTPS Anda.
4. Klik **Run (▶)** untuk tes di HP/Emulator, atau **Build -> Build Bundle(s) / APK(s) -> Build APK(s)** untuk menghasilkan file `.apk`.
