<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProductUnit extends Model
{
    use HasFactory;

    protected $fillable = [
        'product_id', 'unit_name', 'conversion_qty', 'barcode',
        'selling_price', 'wholesale_price', 'is_default',
    ];

    protected function casts(): array
    {
        return [
            'conversion_qty' => 'decimal:4',
            'selling_price' => 'decimal:2',
            'wholesale_price' => 'decimal:2',
            'is_default' => 'boolean',
        ];
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
