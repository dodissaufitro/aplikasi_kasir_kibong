# Deployment Guide — Kibong POS

## 1. Persiapan Environment (`.env`)
```env
APP_NAME="Kibong POS"
APP_ENV=production
APP_DEBUG=false
APP_URL=https://pos.domainanda.com

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=kibong_pos
DB_USERNAME=kibong
DB_PASSWORD=strong_password

MIDTRANS_SERVER_KEY=Mid-server-xxxxxxxxxxxx
MIDTRANS_CLIENT_KEY=Mid-client-xxxxxxxxxxxx
MIDTRANS_IS_PRODUCTION=true
```
Untuk mode Sandbox (testing), set `MIDTRANS_IS_PRODUCTION=false` dan gunakan Server/Client Key Sandbox.

## 2. Menjalankan dengan Docker + Nginx + MySQL 8
```bash
docker compose up -d --build
docker compose exec app php artisan key:generate
docker compose exec app php artisan migrate --force
docker compose exec app php artisan db:seed --force
docker compose exec app php artisan storage:link
docker compose exec app php artisan config:cache
docker compose exec app php artisan route:cache
```

## 3. Konfigurasi Midtrans Webhook
Pada Dashboard Midtrans (Settings -> Payment -> Notification URL), daftarkan endpoint:
`https://pos.domainanda.com/api/v1/webhooks/midtrans`

## 4. Backup Database MySQL 8 Berkala
```bash
mysqldump -u kibong -p kibong_pos | gzip > backup_kibong_pos_$(date +%F).sql.gz
```
