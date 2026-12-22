<?php

namespace App\Services;

use App\Models\CashierShift;
use App\Models\CashMovement;
use App\Models\Expense;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class ShiftService
{
    public function getActiveShift(int $outletId, int $userId): ?CashierShift
    {
        return CashierShift::where('outlet_id', $outletId)
            ->where('user_id', $userId)
            ->where('status', 'open')
            ->latest('opened_at')
            ->first();
    }

    public function openShift(int $businessId, int $outletId, int $userId, float $openingCash, ?string $notes = null): CashierShift
    {
        $existing = $this->getActiveShift($outletId, $userId);
        if ($existing) {
            throw new RuntimeException('Anda masih memiliki shift yang sedang terbuka.');
        }

        $shift = CashierShift::create([
            'business_id' => $businessId,
            'outlet_id' => $outletId,
            'user_id' => $userId,
            'shift_number' => 'SHF-'.now()->format('YmdHis').'-'.$userId,
            'opened_at' => now(),
            'opening_cash' => $openingCash,
            'expected_cash' => $openingCash,
            'status' => 'open',
            'notes' => $notes,
        ]);

        AuditLogService::log('shift.opened', $shift, null, ['opening_cash' => $openingCash], $outletId, $businessId);

        return $shift;
    }

    public function addCashMovement(CashierShift $shift, int $userId, string $type, float $amount, string $reason): CashMovement
    {
        if ($shift->status !== 'open') {
            throw new RuntimeException('Shift sudah ditutup.');
        }

        return DB::transaction(function () use ($shift, $userId, $type, $amount, $reason) {
            $movement = CashMovement::create([
                'cashier_shift_id' => $shift->id,
                'outlet_id' => $shift->outlet_id,
                'user_id' => $userId,
                'type' => $type,
                'amount' => $amount,
                'reason' => $reason,
            ]);

            if ($type === 'cash_in') {
                $shift->increment('cash_in_total', $amount);
            } else {
                $shift->increment('cash_out_total', $amount);
            }

            $shift->refresh();
            $shift->update([
                'expected_cash' => $this->computeExpectedCash($shift),
            ]);

            return $movement;
        });
    }

    public function addExpense(CashierShift $shift, int $userId, string $category, string $title, float $amount, ?string $notes = null): Expense
    {
        return DB::transaction(function () use ($shift, $userId, $category, $title, $amount, $notes) {
            $expense = Expense::create([
                'business_id' => $shift->business_id,
                'outlet_id' => $shift->outlet_id,
                'cashier_shift_id' => $shift->id,
                'user_id' => $userId,
                'category' => $category,
                'title' => $title,
                'amount' => $amount,
                'expense_date' => now()->toDateString(),
                'notes' => $notes,
            ]);

            $shift->increment('expense_total', $amount);
            $shift->refresh();
            $shift->update([
                'expected_cash' => $this->computeExpectedCash($shift),
            ]);

            return $expense;
        });
    }

    public function closeShift(CashierShift $shift, float $actualCash, ?string $notes = null): CashierShift
    {
        if ($shift->status !== 'open') {
            throw new RuntimeException('Shift sudah ditutup.');
        }

        $expected = $this->computeExpectedCash($shift);
        $difference = round($actualCash - $expected, 2);

        $shift->update([
            'closed_at' => now(),
            'expected_cash' => $expected,
            'actual_cash' => $actualCash,
            'cash_difference' => $difference,
            'status' => 'closed',
            'notes' => $notes ?: $shift->notes,
        ]);

        AuditLogService::log('shift.closed', $shift, null, [
            'expected_cash' => $expected,
            'actual_cash' => $actualCash,
            'cash_difference' => $difference,
        ], $shift->outlet_id, $shift->business_id);

        return $shift->fresh();
    }

    public function computeExpectedCash(CashierShift $shift): float
    {
        return round(
            (float) $shift->opening_cash
            + (float) $shift->cash_sales_total
            + (float) $shift->cash_in_total
            - (float) $shift->cash_out_total
            - (float) $shift->expense_total,
            2
        );
    }
}
