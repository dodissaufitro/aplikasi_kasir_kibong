<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProductApiController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $outletId = (int) ($request->header('X-Outlet-Id') ?: $user->default_outlet_id);

        $query = Product::with([
            'category:id,name',
            'brand:id,name',
            'variants' => fn ($q) => $q->where('is_active', true),
            'units',
            'inventories' => fn ($q) => $q->where('outlet_id', $outletId),
        ])
            ->where('business_id', $user->business_id)
            ->where('is_active', true);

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

        return response()->json([
            'data' => $query->orderBy('name')->paginate($request->integer('per_page', 30)),
        ]);
    }

    public function findByBarcode(Request $request, string $barcode): JsonResponse
    {
        $user = $request->user();
        $outletId = (int) ($request->header('X-Outlet-Id') ?: $user->default_outlet_id);

        $product = Product::with([
            'variants' => fn ($q) => $q->where('is_active', true),
            'units',
            'inventories' => fn ($q) => $q->where('outlet_id', $outletId),
        ])
            ->where('business_id', $user->business_id)
            ->where('is_active', true)
            ->where(function ($q) use ($barcode) {
                $q->where('barcode', $barcode)
                    ->orWhere('sku', $barcode)
                    ->orWhereHas('variants', fn ($vq) => $vq->where('barcode', $barcode)->orWhere('sku', $barcode))
                    ->orWhereHas('units', fn ($uq) => $uq->where('barcode', $barcode));
            })
            ->first();

        if (! $product) {
            return response()->json(['message' => 'Produk dengan barcode tersebut tidak ditemukan.'], 404);
        }

        return response()->json(['data' => $product]);
    }
}
