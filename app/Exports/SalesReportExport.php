<?php

namespace App\Exports;

use App\Models\Sale;
use Illuminate\Support\Collection;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;

class SalesReportExport implements FromCollection, WithHeadings, WithMapping
{
    public function __construct(
        private int $businessId,
        private ?int $outletId,
        private string $dateFrom,
        private string $dateTo
    ) {}

    public function collection(): Collection
    {
        return Sale::with(['outlet:id,name', 'user:id,name', 'customer:id,name', 'payments'])
            ->where('business_id', $this->businessId)
            ->when($this->outletId, fn ($q) => $q->where('outlet_id', $this->outletId))
            ->whereDate('created_at', '>=', $this->dateFrom)
            ->whereDate('created_at', '<=', $this->dateTo)
            ->latest()
            ->get();
    }

    public function headings(): array
    {
        return [
            'Invoice',
            'Tanggal',
            'Cabang',
            'Kasir',
            'Pelanggan',
            'Status',
            'Subtotal',
            'Diskon',
            'Pajak',
            'Grand Total',
            'Laba Kotor',
            'Metode Bayar',
        ];
    }

    public function map($sale): array
    {
        return [
            $sale->invoice_number,
            $sale->created_at->format('Y-m-d H:i:s'),
            $sale->outlet?->name ?? '-',
            $sale->user?->name ?? '-',
            $sale->customer?->name ?? 'Umum',
            $sale->status,
            $sale->subtotal,
            (float) $sale->item_discount_total + (float) $sale->order_discount_amount,
            $sale->tax_total,
            $sale->grand_total,
            $sale->gross_profit,
            $sale->payments->pluck('payment_method')->implode(', '),
        ];
    }
}
