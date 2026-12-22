# Database Design & Entity Relationship Diagram (ERD)

Seluruh kolom nominal uang menggunakan `DECIMAL(15, 2)` untuk presisi finansial. Tabel utama menggunakan `softDeletes()` di mana relevan dan foreign key constraints yang ketat.

## Mermaid ERD

```mermaid
erDiagram
    businesses ||--o{ outlets : has
    businesses ||--o{ users : employs
    businesses ||--o{ categories : owns
    businesses ||--o{ brands : owns
    businesses ||--o{ products : owns
    businesses ||--o{ customers : has
    businesses ||--o{ suppliers : has
    businesses ||--o{ promotions : defines
    businesses ||--o{ vouchers : issues

    outlets ||--o{ inventories : stores
    outlets ||--o{ stock_movements : tracks
    outlets ||--o{ cashier_shifts : runs
    outlets ||--o{ sales : processes
    outlets ||--o{ purchases : receives
    outlets ||--o{ expenses : incurs

    categories ||--o{ products : categorizes
    brands ||--o{ products : brands
    products ||--o{ product_variants : has
    products ||--o{ product_units : has
    products ||--o{ inventories : stocked_in
    products ||--o{ stock_movements : moves

    users ||--o{ cashier_shifts : opens
    users ||--o{ sales : serves
    users ||--o{ audit_logs : performs

    cashier_shifts ||--o{ sales : contains
    cashier_shifts ||--o{ cash_movements : records

    customers ||--o{ sales : buys
    customers ||--o{ loyalty_points : earns

    sales ||--o{ sale_items : contains
    sales ||--o{ payments : paid_by
    sales ||--o{ refunds : refunded_by
    payments ||--o{ payment_gateway_logs : logs

    suppliers ||--o{ purchases : supplies
    purchases ||--o{ purchase_items : contains
    purchases ||--o{ purchase_payments : paid_by
```

## Daftar Tabel Inti (30+ Tabel)
1. `businesses` — Data tenant/perusahaan utama.
2. `outlets` — Cabang toko, konfigurasi pajak, alamat, printer, kebijakan shift/stok.
3. `users` — Pengguna sistem dengan `business_id`, `default_outlet_id`, `is_active`, `pin`.
4. `outlet_user` — Pivot akses user ke banyak cabang.
5. `roles`, `permissions`, `model_has_roles`, `model_has_permissions`, `role_has_permissions` — RBAC Spatie Permission.
6. `categories` — Kategori produk.
7. `brands` — Merek produk.
8. `products` — Master produk (`sku`, `barcode`, `cost_price`, `selling_price`, `wholesale_price`, `wholesale_min_qty`, `discount_type`, `discount_value`, `tax_rate`, `min_stock`, `is_active`, `is_bundle`, `has_variants`).
9. `product_variants` — Varian produk (ukuran, warna, rasa) dengan `sku`, `barcode`, `price_adjustment`.
10. `product_units` — Satuan bertingkat (pcs, pack, box/dus) dengan `conversion_qty` dan `selling_price`.
11. `product_bundles` — Komponen produk bundling (`bundle_product_id`, `item_product_id`, `qty`).
12. `inventories` — Stok per `outlet_id` + `product_id` + `product_variant_id`.
13. `stock_movements` — Ledger immutable setiap perubahan stok (`in`, `out`, `adjustment`, `opname`, `transfer_in`, `transfer_out`, `sale`, `purchase`, `return`).
14. `stock_transfers` & `stock_transfer_items` — Transfer stok antar cabang.
15. `customers` — Pelanggan & member (`customer_code`, `membership_level`, `points_balance`, `discount_percent`).
16. `loyalty_points` — Riwayat perolehan & penukaran poin member.
17. `suppliers` — Data pemasok.
18. `cashier_shifts` — Shift kasir (`opening_cash`, `expected_cash`, `actual_cash`, `cash_difference`, `status`).
19. `cash_movements` — Kas masuk/keluar selama shift (`cash_in`, `cash_out`).
20. `expenses` — Pengeluaran operasional cabang/shift.
21. `sales` — Header transaksi penjualan (`invoice_number`, `status`, `payment_status`, `subtotal`, `discount_total`, `tax_total`, `grand_total`, `paid_total`, `change_amount`, `idempotency_key`, `is_held`).
22. `sale_items` — Detail item penjualan (mendukung diskon per item, varian, satuan, catatan).
23. `payments` — Pembayaran (mendukung cash, card, QRIS, e-wallet, VA, bank transfer, split payment, Midtrans Snap `snap_token`, `payment_url`, `gateway_transaction_id`, `expired_at`).
24. `payment_gateway_logs` — Log webhook & request/response Midtrans untuk rekonsiliasi & audit.
25. `refunds` — Pengembalian dana & retur penjualan.
26. `purchases` — Purchase Order & Pembelian (`po_number`, `invoice_number`, `payment_type`, `payment_status`, `due_date`, `total_amount`, `paid_amount`).
27. `purchase_items` — Detail item pembelian & jumlah diterima (`qty_ordered`, `qty_received`).
28. `purchase_payments` — Pembayaran hutang supplier.
29. `promotions` — Aturan promo (persentase, nominal, Buy 1 Get 1, bundling, promo produk/kategori/member/min purchase, periode).
30. `vouchers` — Kode voucher diskon & kuota pemakaian.
31. `audit_logs` — Jejak audit tindakan sensitif.
32. `settings` — Konfigurasi key-value per business/outlet.
