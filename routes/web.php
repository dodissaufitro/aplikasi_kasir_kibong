<?php

use App\Http\Controllers\CategoryBrandController;
use App\Http\Controllers\CustomerCheckoutController;
use App\Http\Controllers\CustomerController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\InventoryController;
use App\Http\Controllers\OutletController;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\PosController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\PromotionController;
use App\Http\Controllers\PurchaseController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\SaleController;
use App\Http\Controllers\ShiftController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    $products = \App\Models\Product::with([
        'category:id,name',
        'brand:id,name',
        'variants' => fn ($q) => $q->where('is_active', true),
        'inventories',
    ])
        ->where('is_active', true)
        ->orderBy('name')
        ->get();

    $categories = \App\Models\Category::where('is_active', true)
        ->orderBy('name')
        ->get(['id', 'name']);

    return Inertia::render('welcome', [
        'products' => $products,
        'categories' => $categories,
        'outlet' => \App\Models\Outlet::where('is_active', true)->first(['id', 'name', 'tax_rate']),
        'midtransClientKey' => config('midtrans.client_key'),
        'midtransIsProduction' => config('midtrans.is_production'),
    ]);
})->name('home');

// Halaman Legalitas Wajib Verifikasi iPaymu
Route::get('syarat-ketentuan', fn () => Inertia::render('legal/terms'))->name('legal.terms');
Route::get('kebijakan-privasi', fn () => Inertia::render('legal/privacy'))->name('legal.privacy');
Route::get('kebijakan-refund', fn () => Inertia::render('legal/refund'))->name('legal.refund');

Route::middleware(['auth'])->group(function () {
    Route::post('customer-checkout', [CustomerCheckoutController::class, 'store'])
        ->middleware('throttle:api')
        ->name('customer.checkout');

    Route::get('my-orders', function (\Illuminate\Http\Request $request) {
        $user = $request->user();
        $search = $request->string('search')->trim()->toString();
        $status = $request->string('status')->trim()->toString();

        $orders = \App\Models\Sale::with(['items', 'payments', 'outlet:id,name'])
            ->where('user_id', $user->id)
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($sq) use ($search) {
                    $sq->where('invoice_number', 'like', "%{$search}%")
                        ->orWhereHas('items', fn ($iq) => $iq->where('product_name', 'like', "%{$search}%"));
                });
            })
            ->when($status !== '' && $status !== 'all', function ($q) use ($status) {
                if ($status === 'paid') {
                    $q->where('payment_status', 'paid');
                } else {
                    $q->where('status', $status);
                }
            })
            ->latest()
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('customer/orders', [
            'orders' => $orders,
            'filters' => [
                'search' => $search,
                'status' => $status ?: 'all',
            ],
        ]);
    })->name('customer.orders');
});

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', [DashboardController::class, 'index'])
        ->middleware('permission:dashboard.view')
        ->name('dashboard');

    // Multi-outlet switcher
    Route::post('outlets/switch', [OutletController::class, 'switchOutlet'])
        ->middleware('permission:dashboard.view|pos.access')
        ->name('outlets.switch');

    // POS & Checkout
    Route::middleware('permission:pos.access')->group(function () {
        Route::get('pos', [PosController::class, 'index'])->name('pos.index');
        Route::post('pos/checkout', [PosController::class, 'checkout'])->name('pos.checkout');
        Route::get('pos/sales/{sale}/receipt-pdf', [PosController::class, 'receiptPdf'])->name('pos.receipt.pdf');
    });

    // Midtrans Payments (authenticated staff)
    Route::middleware('permission:pos.access|sales.view')->group(function () {
        Route::post('payments/{payment}/token', [PaymentController::class, 'createToken'])->name('payments.token');
        Route::post('payments/{payment}/reconcile', [PaymentController::class, 'reconcile'])->name('payments.reconcile');
        Route::post('payments/{payment}/cancel', [PaymentController::class, 'cancel'])->name('payments.cancel');
    });

    // Shifts
    Route::prefix('shifts')->name('shifts.')->middleware('permission:pos.access|shift.open|shift.close')->group(function () {
        Route::get('/', [ShiftController::class, 'index'])->name('index');
        Route::post('open', [ShiftController::class, 'open'])->middleware('permission:shift.open')->name('open');
        Route::post('{shift}/cash-movement', [ShiftController::class, 'cashMovement'])->middleware('permission:shift.cash_movement')->name('cash-movement');
        Route::post('{shift}/expense', [ShiftController::class, 'expense'])->middleware('permission:shift.cash_movement')->name('expense');
        Route::post('{shift}/close', [ShiftController::class, 'close'])->middleware('permission:shift.close')->name('close');
    });

    // Categories Management
    Route::prefix('categories')->name('categories.')->middleware('permission:products.view')->group(function () {
        Route::get('/', [CategoryBrandController::class, 'indexCategories'])->name('index');
        Route::post('/', [CategoryBrandController::class, 'storeCategory'])->middleware('permission:products.create')->name('store');
        Route::put('{category}', [CategoryBrandController::class, 'updateCategory'])->middleware('permission:products.edit')->name('update');
        Route::delete('{category}', [CategoryBrandController::class, 'destroyCategory'])->middleware('permission:products.delete')->name('destroy');
    });

    // Products & Master Data
    Route::prefix('products')->name('products.')->middleware('permission:products.view')->group(function () {
        Route::get('/', [ProductController::class, 'index'])->name('index');
        Route::post('/', [ProductController::class, 'store'])->middleware('permission:products.create')->name('store');
        Route::put('{product}', [ProductController::class, 'update'])->middleware('permission:products.edit')->name('update');
        Route::delete('{product}', [ProductController::class, 'destroy'])->middleware('permission:products.delete')->name('destroy');
        Route::get('{product}/barcode', [ProductController::class, 'barcodeSvg'])->name('barcode');
        Route::get('export/excel', [ProductController::class, 'exportExcel'])->middleware('permission:products.import_export')->name('export');
        Route::post('import/excel', [ProductController::class, 'importExcel'])->middleware('permission:products.import_export')->name('import');
        Route::post('categories', [CategoryBrandController::class, 'storeCategory'])->middleware('permission:products.create')->name('categories.store');
        Route::post('brands', [CategoryBrandController::class, 'storeBrand'])->middleware('permission:products.create')->name('brands.store');
    });

    // Inventory
    Route::prefix('inventory')->name('inventory.')->middleware('permission:inventory.view')->group(function () {
        Route::get('/', [InventoryController::class, 'index'])->name('index');
        Route::post('adjust', [InventoryController::class, 'adjust'])->middleware('permission:inventory.adjust')->name('adjust');
        Route::post('transfer', [InventoryController::class, 'transfer'])->middleware('permission:inventory.transfer')->name('transfer');
    });

    // Purchases & Suppliers
    Route::prefix('purchases')->name('purchases.')->middleware('permission:purchases.view')->group(function () {
        Route::get('/', [PurchaseController::class, 'index'])->name('index');
        Route::post('/', [PurchaseController::class, 'store'])->middleware('permission:purchases.create')->name('store');
        Route::post('suppliers', [PurchaseController::class, 'storeSupplier'])->middleware('permission:purchases.create')->name('suppliers.store');
        Route::post('{purchase}/receive', [PurchaseController::class, 'receive'])->middleware('permission:purchases.receive')->name('receive');
        Route::post('{purchase}/pay', [PurchaseController::class, 'pay'])->middleware('permission:purchases.pay')->name('pay');
    });

    // Sales History, Void & Refund
    Route::prefix('sales')->name('sales.')->middleware('permission:sales.view')->group(function () {
        Route::get('/', [SaleController::class, 'index'])->name('index');
        Route::post('{sale}/confirm-payment', [SaleController::class, 'confirmPayment'])->name('confirm-payment');
        Route::post('{sale}/void', [SaleController::class, 'void'])->middleware('permission:sales.void')->name('void');
        Route::post('{sale}/refund', [SaleController::class, 'refund'])->middleware('permission:sales.refund')->name('refund');
    });

    // Customers & Promotions
    Route::prefix('customers')->name('customers.')->middleware('permission:customers.manage')->group(function () {
        Route::get('/', [CustomerController::class, 'index'])->name('index');
        Route::post('/', [CustomerController::class, 'store'])->name('store');
        Route::post('{customer}/points', [CustomerController::class, 'adjustPoints'])->name('points');
    });

    Route::prefix('promotions')->name('promotions.')->middleware('permission:promotions.manage')->group(function () {
        Route::get('/', [PromotionController::class, 'index'])->name('index');
        Route::post('/', [PromotionController::class, 'storePromotion'])->name('store');
        Route::post('vouchers', [PromotionController::class, 'storeVoucher'])->name('vouchers.store');
    });

    // Reports
    Route::prefix('reports')->name('reports.')->middleware('permission:reports.view')->group(function () {
        Route::get('/', [ReportController::class, 'index'])->name('index');
        Route::get('export/excel', [ReportController::class, 'exportExcel'])->middleware('permission:reports.export')->name('export.excel');
        Route::get('export/pdf', [ReportController::class, 'exportPdf'])->middleware('permission:reports.export')->name('export.pdf');
    });

    // Outlets & Users
    Route::prefix('outlets')->name('outlets.')->middleware('permission:outlets.manage')->group(function () {
        Route::get('/', [OutletController::class, 'index'])->name('index');
        Route::post('/', [OutletController::class, 'store'])->name('store');
        Route::put('{outlet}', [OutletController::class, 'update'])->name('update');
    });

    Route::prefix('users')->name('users.')->middleware('permission:users.manage')->group(function () {
        Route::get('/', [UserController::class, 'index'])->name('index');
        Route::post('/', [UserController::class, 'store'])->name('store');
        Route::put('{user}', [UserController::class, 'update'])->name('update');
    });
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';
