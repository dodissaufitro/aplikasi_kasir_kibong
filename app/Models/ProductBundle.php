<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProductBundle extends Model
{
    use HasFactory;

    protected $fillable = ['bundle_product_id', 'item_product_id', 'item_variant_id', 'qty'];

    protected function casts(): array
    {
        return ['qty' => 'decimal:4'];
    }

    public function bundleProduct(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'bundle_product_id');
    }

    public function itemProduct(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'item_product_id');
    }

    public function itemVariant(): BelongsTo
    {
        return $this->belongsTo(ProductVariant::class, 'item_variant_id');
    }
}
