<?php

namespace App\Http\Controllers;

use App\Exports\ProductsExport;
use App\Imports\ProductsImport;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Inventory;
use App\Models\Product;
use App\Services\AuditLogService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Maatwebsite\Excel\Facades\Excel;
use Picqer\Barcode\BarcodeGeneratorSVG;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class ProductController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $businessId = $user->business_id;
        $activeOutlet = $request->attributes->get('active_outlet');
        $outletId = $activeOutlet?->id ?? $user->default_outlet_id;

        $query = Product::with([
            'category:id,name',
            'brand:id,name',
            'variants',
            'units',
            'inventories' => fn ($q) => $q->where('outlet_id', $outletId),
        ])->where('business_id', $businessId);

        if ($search = $request->string('search')->trim()->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('sku', 'like', "%{$search}%")
                    ->orWhere('barcode', 'like', "%{$search}%");
            });
        }

        if ($categoryId = $request->integer('category_id')) {
            $query->where('category_id', $categoryId);
        }

        return Inertia::render('products/index', [
            'products' => $query->orderBy('name')->paginate(20)->withQueryString(),
            'categories' => Category::where('business_id', $businessId)->where('is_active', true)->orderBy('name')->get(['id', 'name']),
            'brands' => Brand::where('business_id', $businessId)->where('is_active', true)->orderBy('name')->get(['id', 'name']),
            'filters' => $request->only(['search', 'category_id']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        $businessId = $user->business_id;
        $outletId = $request->attributes->get('active_outlet')?->id ?? $user->default_outlet_id;

        $validated = $request->validate([
            'sku' => ['nullable', 'string', 'max:64'],
            'barcode' => ['nullable', 'string', 'max:64'],
            'name' => ['required', 'string', 'max:255'],
            'category_id' => ['nullable', 'exists:categories,id'],
            'brand_id' => ['nullable', 'exists:brands,id'],
            'unit_name' => ['required', 'string', 'max:32'],
            'cost_price' => ['required', 'numeric', 'min:0'],
            'selling_price' => ['required', 'numeric', 'min:0'],
            'wholesale_price' => ['nullable', 'numeric', 'min:0'],
            'wholesale_min_qty' => ['nullable', 'integer', 'min:0'],
            'discount_type' => ['required', 'in:none,percentage,fixed'],
            'discount_value' => ['nullable', 'numeric', 'min:0'],
            'tax_rate' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'min_stock' => ['nullable', 'numeric', 'min:0'],
            'initial_stock' => ['nullable', 'numeric', 'min:0'],
            'is_active' => ['boolean'],
            'description' => ['nullable', 'string'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ]);

        $imagePath = null;
        if ($request->hasFile('image')) {
            $imagePath = '/storage/'.$request->file('image')->store('products', 'public');
        }

        DB::transaction(function () use ($validated, $businessId, $outletId, $imagePath) {
            $sku = ! empty($validated['sku']) ? $validated['sku'] : ('PRD-'.strtoupper(Str::random(6)));
            $barcode = ! empty($validated['barcode']) ? $validated['barcode'] : null;

            $product = Product::create([
                'business_id' => $businessId,
                'category_id' => $validated['category_id'] ?? null,
                'brand_id' => $validated['brand_id'] ?? null,
                'sku' => $sku,
                'barcode' => $barcode,
                'name' => $validated['name'],
                'slug' => Str::slug($validated['name']).'-'.Str::lower(Str::random(4)),
                'description' => $validated['description'] ?? null,
                'unit_name' => $validated['unit_name'],
                'cost_price' => $validated['cost_price'],
                'selling_price' => $validated['selling_price'],
                'wholesale_price' => $validated['wholesale_price'] ?? null,
                'wholesale_min_qty' => $validated['wholesale_min_qty'] ?? 0,
                'discount_type' => $validated['discount_type'],
                'discount_value' => $validated['discount_value'] ?? 0,
                'tax_rate' => $validated['tax_rate'] ?? 0,
                'min_stock' => $validated['min_stock'] ?? 5,
                'image_path' => $imagePath,
                'is_active' => $validated['is_active'] ?? true,
            ]);

            if ($outletId) {
                Inventory::create([
                    'business_id' => $businessId,
                    'outlet_id' => $outletId,
                    'product_id' => $product->id,
                    'quantity' => $validated['initial_stock'] ?? 0,
                    'min_stock' => $product->min_stock,
                ]);
            }

            AuditLogService::log('product.created', $product, null, ['sku' => $product->sku, 'name' => $product->name]);
        });

        return back()->with('success', 'Produk berhasil ditambahkan.');
    }

    public function update(Request $request, Product $product): RedirectResponse
    {
        abort_if($product->business_id !== $request->user()->business_id, 403);

        $validated = $request->validate([
            'sku' => ['nullable', 'string', 'max:64'],
            'barcode' => ['nullable', 'string', 'max:64'],
            'name' => ['required', 'string', 'max:255'],
            'category_id' => ['nullable', 'exists:categories,id'],
            'brand_id' => ['nullable', 'exists:brands,id'],
            'unit_name' => ['required', 'string', 'max:32'],
            'cost_price' => ['required', 'numeric', 'min:0'],
            'selling_price' => ['required', 'numeric', 'min:0'],
            'wholesale_price' => ['nullable', 'numeric', 'min:0'],
            'wholesale_min_qty' => ['nullable', 'integer', 'min:0'],
            'discount_type' => ['required', 'in:none,percentage,fixed'],
            'discount_value' => ['nullable', 'numeric', 'min:0'],
            'tax_rate' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'min_stock' => ['nullable', 'numeric', 'min:0'],
            'is_active' => ['boolean'],
            'description' => ['nullable', 'string'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ]);

        if ($request->hasFile('image')) {
            $validated['image_path'] = '/storage/'.$request->file('image')->store('products', 'public');
        }
        unset($validated['image']);

        $old = $product->only(['sku', 'name', 'cost_price', 'selling_price', 'is_active']);
        $product->update($validated);

        AuditLogService::log('product.updated', $product, $old, $product->only(['sku', 'name', 'cost_price', 'selling_price', 'is_active']));

        return back()->with('success', 'Produk berhasil diperbarui.');
    }

    public function destroy(Request $request, Product $product): RedirectResponse
    {
        abort_if($product->business_id !== $request->user()->business_id, 403);

        $product->delete();
        AuditLogService::log('product.deleted', $product);

        return back()->with('success', 'Produk berhasil dihapus.');
    }

    public function barcodeSvg(Request $request, Product $product): HttpResponse
    {
        abort_if($product->business_id !== $request->user()->business_id, 403);

        $code = $product->barcode ?: $product->sku;
        $generator = new BarcodeGeneratorSVG();
        $svg = $generator->getBarcode($code, $generator::TYPE_CODE_128, 2, 50);

        return response($svg, 200, ['Content-Type' => 'image/svg+xml']);
    }

    public function exportExcel(Request $request): BinaryFileResponse
    {
        return Excel::download(
            new ProductsExport($request->user()->business_id),
            'produk-kibong-pos-'.now()->format('Ymd-His').'.xlsx'
        );
    }

    public function importExcel(Request $request): RedirectResponse
    {
        $request->validate([
            'file' => ['required', 'file', 'mimes:xlsx,xls,csv', 'max:5120'],
        ]);

        $outletId = $request->attributes->get('active_outlet')?->id ?? $request->user()->default_outlet_id;
        Excel::import(new ProductsImport($request->user()->business_id, $outletId), $request->file('file'));

        AuditLogService::log('product.imported_excel');

        return back()->with('success', 'Import produk Excel berhasil.');
    }
}
