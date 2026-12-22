<?php

namespace App\Http\Controllers;

use App\Models\CashierShift;
use App\Services\ShiftService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class ShiftController extends Controller
{
    public function __construct(private ShiftService $shiftService) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        $outletId = $request->attributes->get('active_outlet')?->id ?? $user->default_outlet_id;

        $shifts = CashierShift::with(['user:id,name', 'outlet:id,name', 'cashMovements', 'expenses'])
            ->where('business_id', $user->business_id)
            ->where('outlet_id', $outletId)
            ->latest('opened_at')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('shifts/index', [
            'shifts' => $shifts,
            'activeShift' => $this->shiftService->getActiveShift($outletId, $user->id),
        ]);
    }

    public function open(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'opening_cash' => ['required', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $user = $request->user();
        $outletId = $request->attributes->get('active_outlet')?->id ?? $user->default_outlet_id;

        try {
            $this->shiftService->openShift(
                $user->business_id,
                $outletId,
                $user->id,
                (float) $validated['opening_cash'],
                $validated['notes'] ?? null
            );

            return back()->with('success', 'Shift kasir berhasil dibuka.');
        } catch (Throwable $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    public function cashMovement(Request $request, CashierShift $shift): RedirectResponse
    {
        abort_if($shift->business_id !== $request->user()->business_id, 403);

        $validated = $request->validate([
            'type' => ['required', 'in:cash_in,cash_out'],
            'amount' => ['required', 'numeric', 'gt:0'],
            'reason' => ['required', 'string', 'max:255'],
        ]);

        try {
            $this->shiftService->addCashMovement(
                $shift,
                $request->user()->id,
                $validated['type'],
                (float) $validated['amount'],
                $validated['reason']
            );

            return back()->with('success', 'Mutasi kas shift berhasil dicatat.');
        } catch (Throwable $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    public function expense(Request $request, CashierShift $shift): RedirectResponse
    {
        abort_if($shift->business_id !== $request->user()->business_id, 403);

        $validated = $request->validate([
            'category' => ['required', 'string', 'max:64'],
            'title' => ['required', 'string', 'max:255'],
            'amount' => ['required', 'numeric', 'gt:0'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $this->shiftService->addExpense(
            $shift,
            $request->user()->id,
            $validated['category'],
            $validated['title'],
            (float) $validated['amount'],
            $validated['notes'] ?? null
        );

        return back()->with('success', 'Pengeluaran kasir berhasil dicatat.');
    }

    public function close(Request $request, CashierShift $shift): RedirectResponse
    {
        abort_if($shift->business_id !== $request->user()->business_id, 403);

        $validated = $request->validate([
            'actual_cash' => ['required', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        try {
            $this->shiftService->closeShift($shift, (float) $validated['actual_cash'], $validated['notes'] ?? null);

            return back()->with('success', 'Shift kasir berhasil ditutup.');
        } catch (Throwable $e) {
            return back()->with('error', $e->getMessage());
        }
    }
}
