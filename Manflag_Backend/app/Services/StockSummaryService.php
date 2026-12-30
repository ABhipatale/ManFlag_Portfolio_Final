<?php

namespace App\Services;

use App\Models\Product;
use Illuminate\Support\Collection;

/**
 * One row per thing that physically sits on the shelf: a simple product, or each option of a
 * product with options. The dashboard, inventory and reports all read stock through this class,
 * so they always agree.
 */
class StockSummaryService
{
    public const OUT = 'out_of_stock';
    public const LOW = 'low_stock';
    public const OK = 'in_stock';

    public function rows(string $search = ''): Collection
    {
        return Product::with(['category:id,name', 'variants', 'images'])
            ->when($search !== '', fn ($q) => $q->where(
                fn ($w) => $w->where('name', 'like', "%{$search}%")
                    ->orWhere('sku', 'like', "%{$search}%")
                    ->orWhere('brand', 'like', "%{$search}%")
                    ->orWhereHas('variants', fn ($v) => $v->where('label', 'like', "%{$search}%")->orWhere('sku', 'like', "%{$search}%"))
            ))
            ->orderBy('name')
            ->get()
            ->flatMap(fn (Product $product) => $product->has_variants && $product->variants->isNotEmpty()
                ? $product->variants->map(fn ($variant) => $this->row($product, $variant))
                : [$this->row($product, null)])
            ->values();
    }

    /** Items the owner should act on: out of stock first, then low. Hidden items are ignored. */
    public function alerts(?Collection $rows = null): Collection
    {
        return ($rows ?? $this->rows())
            ->filter(fn (array $row) => $row['is_active'] && $row['status'] !== self::OK)
            ->sortBy(fn (array $row) => [$row['status'] === self::OUT ? 0 : 1, $row['available_stock']])
            ->values();
    }

    private function row(Product $product, $variant): array
    {
        $item = $variant ?? $product;
        $available = max(0, $item->stock_quantity - $item->reserved_quantity);

        return [
            'product_id' => $product->id,
            'product_variant_id' => $variant?->id,
            'product_name' => $product->name,
            'variant_label' => $variant?->label,
            'sku' => $item->sku,
            'image_url' => $product->images->first()?->image_url,
            'category_name' => $product->category?->name,
            'selling_price' => $item->selling_price,
            'stock_quantity' => $item->stock_quantity,
            'reserved_quantity' => $item->reserved_quantity,
            'available_stock' => $available,
            'low_stock_threshold' => $item->low_stock_threshold,
            'is_active' => $product->is_active && ($variant === null || $variant->is_active),
            'status' => $available <= 0
                ? self::OUT
                : ($available <= $item->low_stock_threshold ? self::LOW : self::OK),
        ];
    }
}
