<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StockMovement extends Model
{
    use HasFactory;

    protected $fillable = [
        'business_id', 'outlet_id', 'product_id', 'product_variant_id', 'user_id',
        'type', 'reference_type', 'reference_id', 'qty_change', 'qty_before',
        'qty_after', 'unit_cost', 'notes',
    ];

    protected function casts(): array
    {
        return [
            'qty_change' => 'decimal:4',
            'qty_before' => 'decimal:4',
            'qty_after' => 'decimal:4',
            'unit_cost' => 'decimal:2',
        ];
    }

    public function outlet(): BelongsTo
    {
        return $this->belongsTo(Outlet::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function variant(): BelongsTo
    {
        return $this->belongsTo(ProductVariant::class, 'product_variant_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
