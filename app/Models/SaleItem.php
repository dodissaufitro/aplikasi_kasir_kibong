<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SaleItem extends Model
{
    use HasFactory;

    protected $fillable = [
        'sale_id', 'product_id', 'product_variant_id', 'product_unit_id',
        'sku', 'product_name', 'unit_name', 'conversion_qty', 'qty',
        'cost_price', 'unit_price', 'discount_type', 'discount_value',
        'discount_amount', 'tax_rate', 'tax_amount', 'subtotal', 'total', 'notes',
    ];

    protected function casts(): array
    {
        return [
            'conversion_qty' => 'decimal:4',
            'qty' => 'decimal:4',
            'cost_price' => 'decimal:2',
            'unit_price' => 'decimal:2',
            'discount_value' => 'decimal:2',
            'discount_amount' => 'decimal:2',
            'tax_rate' => 'decimal:2',
            'tax_amount' => 'decimal:2',
            'subtotal' => 'decimal:2',
            'total' => 'decimal:2',
        ];
    }

    public function sale(): BelongsTo
    {
        return $this->belongsTo(Sale::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function variant(): BelongsTo
    {
        return $this->belongsTo(ProductVariant::class, 'product_variant_id');
    }
}
