<?php

namespace App\Http\Controllers;

use App\Models\Promotion;
use App\Models\Voucher;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PromotionController extends Controller
{
    public function index(Request $request): Response
    {
        $businessId = $request->user()->business_id;

        return Inertia::render('promotions/index', [
            'promotions' => Promotion::where('business_id', $businessId)->latest()->get(),
            'vouchers' => Voucher::where('business_id', $businessId)->latest()->get(),
        ]);
    }

    public function storePromotion(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'code' => ['nullable', 'string', 'max:64'],
            'type' => ['required', 'in:percentage,fixed,buy_1_get_1,bundling,member_discount'],
            'scope' => ['required', 'in:all,product,category,customer_level'],
            'discount_value' => ['required', 'numeric', 'min:0'],
            'min_purchase' => ['nullable', 'numeric', 'min:0'],
            'max_discount' => ['nullable', 'numeric', 'min:0'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date'],
        ]);

        Promotion::create([
            ...$validated,
            'business_id' => $request->user()->business_id,
            'min_purchase' => $validated['min_purchase'] ?? 0,
            'is_active' => true,
        ]);

        return back()->with('success', 'Promo berhasil dibuat.');
    }

    public function storeVoucher(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:64'],
            'name' => ['required', 'string', 'max:255'],
            'discount_type' => ['required', 'in:percentage,fixed'],
            'discount_value' => ['required', 'numeric', 'gt:0'],
            'min_purchase' => ['nullable', 'numeric', 'min:0'],
            'max_discount' => ['nullable', 'numeric', 'min:0'],
            'usage_limit' => ['nullable', 'integer', 'min:1'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date'],
        ]);

        Voucher::create([
            ...$validated,
            'code' => strtoupper(trim($validated['code'])),
            'business_id' => $request->user()->business_id,
            'min_purchase' => $validated['min_purchase'] ?? 0,
            'is_active' => true,
        ]);

        return back()->with('success', 'Voucher berhasil dibuat.');
    }
}
