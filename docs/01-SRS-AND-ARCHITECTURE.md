# Software Requirement Specification (SRS) & System Architecture

## 1. Ringkasan Sistem
**Kibong POS** adalah sistem Point of Sale (POS) Digital multi-outlet berbasis web yang dirancang untuk operasional bisnis retail, toko, minimarket, restoran, dan UMKM. Sistem dibangun dengan arsitektur modular yang memisahkan HTTP Controllers, Form Requests, Domain Services, Eloquent Models, dan API Resources.

## 2. Arsitektur Teknologi
- **Backend**: Laravel 12 (PHP 8.2+), Inertia.js v2 (SPA experience) + RESTful API (`/api/v1`)
- **Frontend**: React 19 + TypeScript + Tailwind CSS v4 + shadcn/ui + Lucide Icons + Recharts
- **Database**: MySQL 8 (menggunakan `DECIMAL(15,2)` untuk seluruh nominal uang; SQLite `:memory:` untuk automated test suite)
- **Authentication & Authorization**:
  - Web: Laravel Session + CSRF + Inertia
  - API: Laravel Sanctum Bearer Token
  - RBAC: `spatie/laravel-permission` dengan 6 role utama (`Super Admin`, `Admin Toko`, `Manager`, `Kasir`, `Gudang`, `Owner`) + business/outlet scoping
- **Payment Gateway**: Midtrans Snap (`MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, `MIDTRANS_IS_PRODUCTION`), webhook signature SHA-512 verification, dan idempotency key
- **Export & Printing**: `barryvdh/laravel-dompdf` (PDF & thermal receipt 58mm/80mm), `maatwebsite/excel` (Import/Export Excel), `picqer/php-barcode-generator` (Barcode PNG/SVG)
- **Deployment**: Docker (PHP-FPM 8.2 + Node build + Nginx + MySQL 8 + Redis)

## 3. Multi-Tenant & Multi-Outlet Architecture
```
Business (Tenant)
 └── Outlet (Cabang / Toko)
      ├── Warehouse / Inventory (Stok per cabang)
      ├── Cashier Shifts (Shift kasir per cabang)
      ├── Sales & Payments (Transaksi per cabang)
      ├── Purchases & Stock Movements (Pembelian & kartu stok per cabang)
      └── Users (User terikat pada Business & Outlet akses)
```

## 4. Struktur Folder Aplikasi
```text
app/
├── Http/
│   ├── Controllers/
│   │   ├── Api/V1/          # REST API endpoints (Sanctum)
│   │   ├── Auth/            # Web Auth & Session
│   │   ├── PosController.php
│   │   ├── ProductController.php
│   │   ├── InventoryController.php
│   │   ├── PurchaseController.php
│   │   ├── SaleController.php
│   │   ├── ShiftController.php
│   │   ├── CustomerController.php
│   │   ├── PromotionController.php
│   │   ├── ReportController.php
│   │   └── MidtransWebhookController.php
│   ├── Middleware/          # Role, Permission, Outlet Context, Security Headers
│   ├── Requests/            # FormRequest validation classes
│   └── Resources/           # API JSON Resources
├── Models/                  # Eloquent Models (SoftDeletes, Scopes, Relationships)
├── Services/
│   ├── CheckoutService.php
│   ├── InventoryService.php
│   ├── MidtransService.php
│   ├── PromotionService.php
│   ├── ShiftService.php
│   ├── ReportService.php
│   └── AuditLogService.php
database/
├── migrations/
└── seeders/
resources/js/
├── components/ui/           # shadcn/ui components
├── layouts/                 # AppLayout, AuthLayout, PosLayout
├── pages/
│   ├── dashboard.tsx
│   ├── pos/                 # POS Cashier Interface + Receipt 58mm/80mm
│   ├── products/            # Master Data Produk, Kategori, Brand, Satuan
│   ├── inventory/           # Stock In/Out/Adjustment/Opname/Transfer/Ledger
│   ├── purchases/           # Supplier, PO, Goods Receipt, Hutang
│   ├── sales/               # Riwayat Penjualan, Detail, Retur, Void, Refund
│   ├── shifts/              # Open/Close Shift, Cash In/Out, Expense
│   ├── customers/           # Member, Loyalty Point, Voucher
│   ├── promotions/          # Promo & Diskon
│   ├── reports/             # Laporan Lengkap + Export PDF/Excel
│   ├── outlets/             # Multi-Outlet & User RBAC Management
│   └── settings/            # Profile, Password, Appearance, Store Settings
routes/
├── web.php
├── api.php
└── auth.php
docs/
├── 01-SRS-AND-ARCHITECTURE.md
├── 02-DATABASE-ERD.md
├── 03-OPENAPI.yaml
├── 04-DEPLOYMENT-GUIDE.md
└── 05-USER-MANUAL.md
```

## 5. Keamanan (Security-by-Design)
1. **Payment Security**: Server Key Midtrans hanya disimpan di `.env` backend, tidak pernah dikirim ke frontend. Signature webhook diverifikasi menggunakan `SHA512(order_id + status_code + gross_amount + server_key)`.
2. **Idempotency & Locking**: Checkout dan webhook menggunakan `DB::transaction()` dengan `lockForUpdate()` pada `inventories` dan `sales`, serta `idempotency_key` unik untuk mencegah transaksi/callback ganda.
3. **RBAC & Least Privilege**: Semua endpoint dilindungi middleware `auth`, `permission`, dan `EnsureOutletAccess`. Tindakan sensitif (void, refund, stock adjustment) wajib tercatat pada `audit_logs`.
4. **Rate Limiting & Validation**: Rate limiter khusus pada `/login`, `/api/v1/auth/login`, dan `/api/v1/webhooks/midtrans`. Seluruh input divalidasi via `FormRequest`.
