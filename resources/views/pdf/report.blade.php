<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Laporan Penjualan {{ $dateFrom }} - {{ $dateTo }}</title>
    <style>
        body { font-family: DejaVu Sans, sans-serif; font-size: 11px; color: #1e293b; }
        h1 { font-size: 16px; margin-bottom: 4px; }
        .meta { color: #64748b; margin-bottom: 14px; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        th, td { border: 1px solid #cbd5e1; padding: 6px; text-align: left; }
        th { background: #f1f5f9; font-weight: bold; }
        .right { text-align: right; }
    </style>
</head>
<body>
    <h1>Laporan Penjualan Kibong POS</h1>
    <div class="meta">Periode: {{ $dateFrom }} s/d {{ $dateTo }}</div>

    <table>
        <thead>
            <tr>
                <th>No. Invoice</th>
                <th>Tanggal</th>
                <th>Cabang</th>
                <th>Kasir</th>
                <th>Status</th>
                <th class="right">Grand Total</th>
                <th class="right">Laba Kotor</th>
            </tr>
        </thead>
        <tbody>
            @foreach($sales as $sale)
                <tr>
                    <td>{{ $sale->invoice_number }}</td>
                    <td>{{ $sale->created_at->format('d/m/Y H:i') }}</td>
                    <td>{{ $sale->outlet?->name ?? '-' }}</td>
                    <td>{{ $sale->user?->name ?? '-' }}</td>
                    <td>{{ strtoupper($sale->status) }}</td>
                    <td class="right">Rp {{ number_format((float) $sale->grand_total, 0, ',', '.') }}</td>
                    <td class="right">Rp {{ number_format((float) $sale->gross_profit, 0, ',', '.') }}</td>
                </tr>
            @endforeach
        </tbody>
        <tfoot>
            <tr>
                <th colspan="5" class="right">TOTAL</th>
                <th class="right">Rp {{ number_format((float) $totalRevenue, 0, ',', '.') }}</th>
                <th class="right">Rp {{ number_format((float) $totalProfit, 0, ',', '.') }}</th>
            </tr>
        </tfoot>
    </table>
</body>
</html>
