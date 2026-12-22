<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Struk {{ $sale->invoice_number }}</title>
    <style>
        body {
            font-family: 'DejaVu Sans Mono', monospace;
            font-size: {{ $width === '58mm' ? '8px' : '10px' }};
            margin: 0;
            padding: 8px;
            color: #111827;
        }
        .center { text-align: center; }
        .right { text-align: right; }
        .bold { font-weight: bold; }
        .divider { border-top: 1px dashed #4b5563; margin: 6px 0; }
        table { width: 100%; border-collapse: collapse; }
        td { vertical-align: top; padding: 2px 0; }
    </style>
</head>
<body>
    <div class="center">
        <div class="bold" style="font-size: {{ $width === '58mm' ? '11px' : '13px' }};">
            {{ $sale->business?->name ?? 'Kibong POS' }}
        </div>
        <div>{{ $sale->outlet?->name }}</div>
        <div>{{ $sale->outlet?->address }}</div>
        <div>Telp: {{ $sale->outlet?->phone }}</div>
    </div>

    <div class="divider"></div>

    <table>
        <tr><td>No</td><td class="right">{{ $sale->invoice_number }}</td></tr>
        <tr><td>Tgl</td><td class="right">{{ $sale->created_at->format('d/m/Y H:i') }}</td></tr>
        <tr><td>Kasir</td><td class="right">{{ $sale->user?->name }}</td></tr>
        <tr><td>Pelanggan</td><td class="right">{{ $sale->customer?->name ?? 'Umum' }}</td></tr>
    </table>

    <div class="divider"></div>

    <table>
        @foreach($sale->items as $item)
            <tr>
                <td colspan="2" class="bold">{{ $item->product_name }}</td>
            </tr>
            <tr>
                <td>{{ number_format((float) $item->qty, 0) }} {{ $item->unit_name }} x {{ number_format((float) $item->unit_price, 0, ',', '.') }}</td>
                <td class="right">{{ number_format((float) $item->subtotal, 0, ',', '.') }}</td>
            </tr>
            @if((float) $item->discount_amount > 0)
                <tr>
                    <td style="padding-left: 8px;">Diskon</td>
                    <td class="right">-{{ number_format((float) $item->discount_amount, 0, ',', '.') }}</td>
                </tr>
            @endif
        @endforeach
    </table>

    <div class="divider"></div>

    <table>
        <tr><td>Subtotal</td><td class="right">Rp {{ number_format((float) $sale->subtotal, 0, ',', '.') }}</td></tr>
        @if((float) $sale->item_discount_total + (float) $sale->order_discount_amount > 0)
            <tr>
                <td>Total Diskon</td>
                <td class="right">-Rp {{ number_format((float) $sale->item_discount_total + (float) $sale->order_discount_amount, 0, ',', '.') }}</td>
            </tr>
        @endif
        <tr><td>Pajak</td><td class="right">Rp {{ number_format((float) $sale->tax_total, 0, ',', '.') }}</td></tr>
        <tr class="bold" style="font-size: {{ $width === '58mm' ? '10px' : '12px' }};">
            <td>GRAND TOTAL</td>
            <td class="right">Rp {{ number_format((float) $sale->grand_total, 0, ',', '.') }}</td>
        </tr>
    </table>

    <div class="divider"></div>

    <table>
        @foreach($sale->payments as $payment)
            <tr>
                <td>{{ strtoupper($payment->payment_method) }}</td>
                <td class="right">Rp {{ number_format((float) $payment->tendered_amount ?: (float) $payment->amount, 0, ',', '.') }}</td>
            </tr>
        @endforeach
        <tr><td>Kembalian</td><td class="right">Rp {{ number_format((float) $sale->change_amount, 0, ',', '.') }}</td></tr>
    </table>

    <div class="divider"></div>

    <div class="center">
        @if($sale->outlet?->receipt_header)
            <div class="bold">{{ $sale->outlet->receipt_header }}</div>
        @endif
        @if($sale->outlet?->receipt_footer)
            <div style="margin-top: 4px;">{{ $sale->outlet->receipt_footer }}</div>
        @endif
    </div>
</body>
</html>
