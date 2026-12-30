<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Product extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'category_id',
        'name',
        'slug',
        'sku',
        'brand',
        'short_description',
        'description',
        'selling_price',
        'original_price',
        'stock_quantity',
        'reserved_quantity',
        'low_stock_threshold',
        'has_variants',
        'weight',
        'serving_size',
        'product_type',
        'manufacturer',
        'expiry_date',
        'specifications',
        'is_active',
        'is_featured',
        'display_order',
        'is_visible',
    ];

    protected $casts = [
        'selling_price' => 'decimal:2',
        'original_price' => 'decimal:2',
        'stock_quantity' => 'integer',
        'reserved_quantity' => 'integer',
        'low_stock_threshold' => 'integer',
        'has_variants' => 'boolean',
        'expiry_date' => 'date:Y-m-d',
        'specifications' => 'array',
        'is_active' => 'boolean',
        'is_featured' => 'boolean',
        'display_order' => 'integer',
        'is_visible' => 'boolean',
    ];

    protected $appends = [
        'available_stock',
        'discount_percent',
        'stock_status',
    ];

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class)->withTrashed();
    }

    public function images(): HasMany
    {
        return $this->hasMany(ProductImage::class)->orderByDesc('is_primary')->orderBy('sort_order');
    }

    public function variants(): HasMany
    {
        return $this->hasMany(ProductVariant::class);
    }

    public function activeVariants(): HasMany
    {
        return $this->hasMany(ProductVariant::class)->where('is_active', true);
    }

    public function inventoryTransactions(): HasMany
    {
        return $this->hasMany(InventoryTransaction::class)->latest();
    }

    public function orderItems(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function scopeStorefront(Builder $query): Builder
    {
        return $query->where('is_active', true)
            ->where('is_visible', true)
            ->whereHas('category', fn (Builder $q) => $q->where('is_active', true));
    }

    public function getAvailableStockAttribute(): int
    {
        if ($this->has_variants) {
            if ($this->relationLoaded('variants')) {
                return (int) $this->variants
                    ->where('is_active', true)
                    ->sum(fn (ProductVariant $v) => max(0, $v->stock_quantity - $v->reserved_quantity));
            }
            if ($this->relationLoaded('activeVariants')) {
                return (int) $this->activeVariants->sum('available_stock');
            }
            return (int) $this->variants()
                ->where('is_active', true)
                ->selectRaw('COALESCE(SUM(CASE WHEN stock_quantity > reserved_quantity THEN stock_quantity - reserved_quantity ELSE 0 END), 0) as total')
                ->value('total');
        }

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
