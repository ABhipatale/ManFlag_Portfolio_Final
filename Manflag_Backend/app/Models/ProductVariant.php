<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class ProductVariant extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'product_id',
        'sku',
        'label',
        'flavour',
        'size',
        'weight',
        'selling_price',
        'original_price',
        'stock_quantity',
        'reserved_quantity',
        'low_stock_threshold',
        'is_active',
    ];

    protected $casts = [
        'selling_price' => 'decimal:2',
        'original_price' => 'decimal:2',
        'stock_quantity' => 'integer',
        'reserved_quantity' => 'integer',
        'low_stock_threshold' => 'integer',
        'is_active' => 'boolean',
    ];

    protected $appends = [
        'available_stock',
        'discount_percent',
        'stock_status',
    ];

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class)->withTrashed();
    }

    public function getAvailableStockAttribute(): int
    {
        return max(0, (int) $this->stock_quantity - (int) $this->reserved_quantity);
    }

    public function getDiscountPercentAttribute(): int
    {
        $orig = (float) ($this->original_price ?? 0);
        $sell = (float) $this->selling_price;
        if ($orig > 0 && $orig > $sell) {
            return (int) round((($orig - $sell) / $orig) * 100);
        }
        return 0;
    }

    public function getStockStatusAttribute(): string
    {
        $available = $this->available_stock;
        if ($available <= 0) {
            return 'out_of_stock';
        }
        if ($available <= (int) $this->low_stock_threshold) {
            return 'low_stock';
        }
        return 'in_stock';
    }
}
