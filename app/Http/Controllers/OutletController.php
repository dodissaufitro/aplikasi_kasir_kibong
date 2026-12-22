<?php

namespace App\Http\Controllers;

use App\Models\Outlet;
use App\Services\AuditLogService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class OutletController extends Controller
{
    public function index(Request $request): Response
    {
        $outlets = Outlet::where('business_id', $request->user()->business_id)
            ->orderBy('name')
            ->get();

        return Inertia::render('outlets/index', [
            'outlets' => $outlets,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'code' => ['required', 'string', 'max:32'],
            'email' => ['nullable', 'email'],
            'phone' => ['nullable', 'string', 'max:32'],
            'address' => ['nullable', 'string'],
            'city' => ['nullable', 'string', 'max:100'],
            'tax_rate' => ['required', 'numeric', 'min:0', 'max:100'],
            'service_charge_rate' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'require_open_shift' => ['boolean'],
            'allow_negative_stock' => ['boolean'],
            'printer_width' => ['required', 'in:58mm,80mm'],
            'receipt_header' => ['nullable', 'string', 'max:255'],
            'receipt_footer' => ['nullable', 'string', 'max:255'],
        ]);

        $outlet = Outlet::create([
            ...$validated,
            'business_id' => $request->user()->business_id,
            'service_charge_rate' => $validated['service_charge_rate'] ?? 0,
            'require_open_shift' => $validated['require_open_shift'] ?? true,
            'allow_negative_stock' => $validated['allow_negative_stock'] ?? false,
            'is_active' => true,
        ]);

        AuditLogService::log('outlet.created', $outlet, null, $outlet->toArray());

        return back()->with('success', 'Cabang baru berhasil ditambahkan.');
    }

    public function update(Request $request, Outlet $outlet): RedirectResponse
    {
        abort_if($outlet->business_id !== $request->user()->business_id, 403);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['nullable', 'email'],
            'phone' => ['nullable', 'string', 'max:32'],
            'address' => ['nullable', 'string'],
            'city' => ['nullable', 'string', 'max:100'],
            'tax_rate' => ['required', 'numeric', 'min:0', 'max:100'],
            'service_charge_rate' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'require_open_shift' => ['boolean'],
            'allow_negative_stock' => ['boolean'],
            'printer_width' => ['required', 'in:58mm,80mm'],
            'receipt_header' => ['nullable', 'string', 'max:255'],
            'receipt_footer' => ['nullable', 'string', 'max:255'],
            'is_active' => ['boolean'],
        ]);

        $outlet->update($validated);

        AuditLogService::log('outlet.updated', $outlet, null, $validated);

        return back()->with('success', 'Konfigurasi cabang berhasil diperbarui.');
    }

    public function switchOutlet(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'outlet_id' => ['required', 'exists:outlets,id'],
        ]);

        abort_unless($request->user()->hasOutletAccess((int) $validated['outlet_id']), 403);

        $request->session()->put('active_outlet_id', (int) $validated['outlet_id']);

        return back()->with('success', 'Cabang aktif berhasil diganti.');
    }
}
