<?php

namespace App\Http\Controllers;

use App\Models\Customer;
use App\Models\LoyaltyPoint;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CustomerController extends Controller
{
    public function index(Request $request): Response
    {
        $businessId = $request->user()->business_id;

        $customers = Customer::withCount('sales')
            ->where('business_id', $businessId)
            ->orderBy('name')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('customers/index', [
            'customers' => $customers,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:32'],
            'email' => ['nullable', 'email'],
            'address' => ['nullable', 'string'],
            'membership_level' => ['required', 'in:regular,silver,gold,platinum'],
            'discount_percent' => ['nullable', 'numeric', 'min:0', 'max:100'],
        ]);

        Customer::create([
            ...$validated,
            'business_id' => $request->user()->business_id,
            'customer_code' => 'MBR-'.now()->format('ymd').'-'.random_int(100, 999),
            'discount_percent' => $validated['discount_percent'] ?? 0,
            'is_active' => true,
        ]);

        return back()->with('success', 'Pelanggan berhasil ditambahkan.');
    }

    public function adjustPoints(Request $request, Customer $customer): RedirectResponse
    {
        abort_if($customer->business_id !== $request->user()->business_id, 403);

        $validated = $request->validate([
            'points' => ['required', 'integer'],
            'description' => ['required', 'string', 'max:255'],
        ]);

        $newBalance = max(0, $customer->points_balance + (int) $validated['points']);
        $customer->update(['points_balance' => $newBalance]);

        LoyaltyPoint::create([
            'business_id' => $customer->business_id,
            'customer_id' => $customer->id,
            'type' => 'adjust',
            'points' => (int) $validated['points'],
            'balance_after' => $newBalance,
            'description' => $validated['description'],
            'created_by' => $request->user()->id,
        ]);

        return back()->with('success', 'Poin pelanggan berhasil disesuaikan.');
    }
}
