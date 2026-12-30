<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\ProductVariant;
use App\Models\StoreSetting;
use App\Services\ImageUploadService;
use App\Services\InventoryService;
use App\Support\Limits;
use App\Support\UniqueSlug;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class ProductController extends Controller
{
    public function __construct(
        private readonly ImageUploadService $imageUploadService,
        private readonly InventoryService $inventoryService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = Product::with(['category:id,name,slug', 'images', 'variants']);

        if ($search = trim((string) $request->query('search', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('sku', 'like', "%{$search}%")
                    ->orWhere('brand', 'like', "%{$search}%");
            });
        }

        if ($categoryId = $request->query('category_id')) {
            $query->where('category_id', $categoryId);
        }

        match ($request->query('status')) {
            'active' => $query->where('is_active', true),
            'inactive' => $query->where('is_active', false),
            'archived' => $query->onlyTrashed(),
            default => null,
        };

        if ($request->boolean('featured')) {
            $query->where('is_featured', true);
        }

        // A product with options matches when any of its options is low or out
        $available = '(stock_quantity - reserved_quantity)';
        $stockCondition = match ($request->query('stock')) {
            'out_of_stock' => "{$available} <= 0",
            'low_stock' => "{$available} > 0 AND {$available} <= low_stock_threshold",
            default => null,
        };
        if ($stockCondition) {
            $query->where(fn ($q) => $q
                ->where(fn ($simple) => $simple->where('has_variants', false)->whereRaw($stockCondition))
                ->orWhere(fn ($options) => $options->where('has_variants', true)
                    ->whereHas('variants', fn ($v) => $v->where('is_active', true)->whereRaw($stockCondition))));
        }

        $perPage = min(100, max(1, (int) $request->query('per_page', 15)));
        $paginated = $query->latest()->latest('id')->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $paginated,
        ]);
    }

    public function show(Product $product): JsonResponse
    {
        $product->load(['category:id,name,slug', 'images', 'variants']);

        return response()->json([
            'success' => true,
            'data' => $product,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'category_id' => 'required|integer|exists:categories,id',
            'name' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255|unique:products,slug',
            'sku' => 'nullable|string|max:100|unique:products,sku',
            'brand' => 'nullable|string|max:255',
            'short_description' => 'nullable|string|max:500',
            'description' => 'nullable|string|max:' . Limits::LONG_TEXT,
            'selling_price' => 'nullable|numeric|min:0|max:' . Limits::PRICE,
            'original_price' => 'nullable|numeric|min:0|max:' . Limits::PRICE,
            'stock_quantity' => 'nullable|integer|min:0|max:' . Limits::STOCK,
            'low_stock_threshold' => 'nullable|integer|min:0|max:' . Limits::STOCK,
            'has_variants' => 'nullable|boolean',
            'weight' => 'nullable|string|max:100',
            'serving_size' => 'nullable|string|max:100',
            'product_type' => 'nullable|string|max:100',
            'manufacturer' => 'nullable|string|max:255',
            'expiry_date' => 'nullable|date',
            'specifications' => 'nullable',
            'is_active' => 'nullable|boolean',
            'is_featured' => 'nullable|boolean',
            'display_order' => 'nullable|integer|min:0|max:' . Limits::POSITION,
            'is_visible' => 'nullable|boolean',
            'variants' => 'nullable',
            'images' => 'nullable|array|max:8',
            'images.*' => 'image|mimes:jpg,jpeg,png,webp|max:4096',
        ]);

        $product = DB::transaction(function () use ($request, $validated) {
            $slug = UniqueSlug::for(Product::class, $validated['slug'] ?? $validated['name'], 'product');

            $specs = $this->parseJsonField($validated['specifications'] ?? null);
            $variantsData = $this->parseJsonField($validated['variants'] ?? null);
            $hasVariants = (bool) ($validated['has_variants'] ?? (!empty($variantsData)));

            if (!$hasVariants && !isset($validated['selling_price'])) {
                throw ValidationException::withMessages(['selling_price' => ['Please enter the selling price.']]);
            }

            $product = Product::create([
                'category_id' => $validated['category_id'],
                'name' => $validated['name'],
                'slug' => $slug,
                'sku' => $validated['sku'] ?? $this->uniqueSku($validated['name']),
                'brand' => $validated['brand'] ?? null,
                'short_description' => $validated['short_description'] ?? null,
                'description' => $validated['description'] ?? null,
                'selling_price' => $validated['selling_price'] ?? 0,
                'original_price' => $validated['original_price'] ?? null,
                'low_stock_threshold' => $validated['low_stock_threshold'] ?? $this->defaultThreshold(),
                'has_variants' => $hasVariants,
                'weight' => $validated['weight'] ?? null,
                'serving_size' => $validated['serving_size'] ?? null,
                'product_type' => $validated['product_type'] ?? null,
                'manufacturer' => $validated['manufacturer'] ?? null,
                'expiry_date' => $validated['expiry_date'] ?? null,
                'specifications' => $specs,
                'is_active' => array_key_exists('is_active', $validated) ? (bool) $validated['is_active'] : true,
                'is_featured' => (bool) ($validated['is_featured'] ?? false),
                'display_order' => (int) ($validated['display_order'] ?? 0),
                'is_visible' => array_key_exists('is_visible', $validated) ? (bool) $validated['is_visible'] : true,
            ]);

            if ($hasVariants) {
                $this->syncVariants($product, is_array($variantsData) ? $variantsData : []);
            } else {
                $this->setStock($product, null, (int) ($validated['stock_quantity'] ?? 0), 'Opening stock');
            }

            if ($request->hasFile('images')) {
                foreach ($request->file('images') as $index => $file) {
                    $path = $this->imageUploadService->upload($file, 'products');
                    $product->images()->create([
                        'image_path' => $path,
                        'alt_text' => $product->name,
                        'is_primary' => $index === 0,
                        'sort_order' => $index,
                    ]);
                }
            }

            return $product->refresh()->load(['category:id,name,slug', 'images', 'variants']);
        });

        return response()->json([
            'success' => true,
            'message' => 'Product created.',
            'data' => $product,
        ], 201);
    }

    public function update(Request $request, Product $product): JsonResponse
    {
        $validated = $request->validate([
            'category_id' => 'sometimes|required|integer|exists:categories,id',
            'name' => 'sometimes|required|string|max:255',
            'slug' => "sometimes|nullable|string|max:255|unique:products,slug,{$product->id}",
            'sku' => "sometimes|required|string|max:100|unique:products,sku,{$product->id}",
            'brand' => 'nullable|string|max:255',
            'short_description' => 'nullable|string|max:500',
            'description' => 'nullable|string|max:' . Limits::LONG_TEXT,
            'selling_price' => 'sometimes|required|numeric|min:0|max:' . Limits::PRICE,
            'original_price' => 'nullable|numeric|min:0|max:' . Limits::PRICE,
            'stock_quantity' => 'sometimes|integer|min:0|max:' . Limits::STOCK,
            'low_stock_threshold' => 'sometimes|integer|min:0|max:' . Limits::STOCK,
            'has_variants' => 'sometimes|boolean',
            'weight' => 'nullable|string|max:100',
            'serving_size' => 'nullable|string|max:100',
            'product_type' => 'nullable|string|max:100',
            'manufacturer' => 'nullable|string|max:255',
            'expiry_date' => 'nullable|date',
            'specifications' => 'nullable',
            'is_active' => 'sometimes|boolean',
            'is_featured' => 'sometimes|boolean',
            'display_order' => 'sometimes|integer|min:0|max:' . Limits::POSITION,
            'is_visible' => 'sometimes|boolean',
            'variants' => 'nullable',
            'images' => 'nullable|array|max:8',
            'images.*' => 'image|mimes:jpg,jpeg,png,webp|max:4096',
        ]);

        $updated = DB::transaction(function () use ($request, $validated, $product) {
            $fields = [
                'category_id', 'name', 'sku', 'brand', 'short_description',
                'description', 'selling_price', 'original_price',
                'low_stock_threshold', 'has_variants', 'weight', 'serving_size',
                'product_type', 'manufacturer', 'expiry_date', 'is_active',
                'is_featured', 'display_order', 'is_visible',
            ];

            foreach ($fields as $field) {
                if (array_key_exists($field, $validated)) {
                    $product->{$field} = $validated[$field];
                }
            }

            if (array_key_exists('slug', $validated) && $validated['slug']) {
                $product->slug = UniqueSlug::for(Product::class, $validated['slug'], 'product', $product->id);
            }

            if (array_key_exists('specifications', $validated)) {
                $product->specifications = $this->parseJsonField($validated['specifications']);
            }

            $product->save();

            if (array_key_exists('variants', $validated)) {
                $variantsData = $this->parseJsonField($validated['variants']);
                if (is_array($variantsData)) {
                    $this->syncVariants($product, $variantsData);
                }
            }

            // Stock changes go through the inventory service, so they are checked and logged
            if (isset($validated['stock_quantity']) && !$product->has_variants) {
                $this->setStock($product, null, (int) $validated['stock_quantity'], 'Changed in product form');
            }

            if ($request->hasFile('images')) {
                $hasPrimary = $product->images()->where('is_primary', true)->exists();
                $nextOrder = ((int) $product->images()->max('sort_order')) + 1;
                foreach ($request->file('images') as $index => $file) {
                    $path = $this->imageUploadService->upload($file, 'products');
                    $product->images()->create([
                        'image_path' => $path,
                        'alt_text' => $product->name,
                        'is_primary' => !$hasPrimary && $index === 0,
                        'sort_order' => $nextOrder + $index,
                    ]);
                }
            }

            return $product->refresh()->load(['category:id,name,slug', 'images', 'variants']);
        });

        return response()->json([
            'success' => true,
            'message' => 'Product updated.',
            'data' => $updated,
        ]);
    }

    public function destroy(Product $product): JsonResponse
    {
        $product->is_active = false;
        $product->is_visible = false;
        $product->save();
        $product->delete();

        return response()->json([
            'success' => true,
            'message' => 'Product archived safely. Historical orders remain intact.',
        ]);
    }

    public function restore(int $id): JsonResponse
    {
        $product = Product::onlyTrashed()->findOrFail($id);
        $product->restore();

        // Comes back hidden, so price and stock can be checked before customers see it
        $product->update(['is_active' => false, 'is_visible' => true]);

        return response()->json([
            'success' => true,
            'message' => 'Product restored. It stays hidden until you show it on the website.',
            'data' => $product,
        ]);
    }

    public function deleteImage(Product $product, ProductImage $image): JsonResponse
    {
        if ($image->product_id !== $product->id) {
            return response()->json(['success' => false, 'message' => 'Image does not belong to this product.'], 404);
        }

        $wasPrimary = $image->is_primary;
        $this->imageUploadService->delete($image->image_path);
        $image->delete();

        if ($wasPrimary) {
            $next = $product->images()->orderBy('sort_order')->first();
            if ($next) {
                $next->is_primary = true;
                $next->save();
            }
        }

        return response()->json(['success' => true, 'message' => 'Image deleted.']);
    }

    public function setPrimaryImage(Product $product, ProductImage $image): JsonResponse
    {
        if ($image->product_id !== $product->id) {
            return response()->json(['success' => false, 'message' => 'Image does not belong to this product.'], 404);
        }

        $product->images()->update(['is_primary' => false]);
        $image->is_primary = true;
        $image->save();

        return response()->json(['success' => true, 'message' => 'Primary image updated.']);
    }

    private function parseJsonField(mixed $value): mixed
    {
        if (is_string($value)) {
            $decoded = json_decode($value, true);
            return json_last_error() === JSON_ERROR_NONE ? $decoded : null;
        }
        return $value;
    }

    /**
     * Save the full list of options for a product. Options missing from the list are removed.
     */
    private function syncVariants(Product $product, array $variantsData): void
    {
        if ($variantsData === []) {
            throw ValidationException::withMessages([
                'variants' => ['Add at least one option, or switch options off.'],
            ]);
        }

        // Options arrive as JSON text, so the request rules above never saw what is inside
        Validator::make(['options' => array_values($variantsData)], [
            'options' => 'max:100',
            'options.*' => 'array',
            'options.*.id' => 'nullable|integer',
            'options.*.label' => 'nullable|string|max:255',
            'options.*.sku' => 'nullable|string|max:100',
            'options.*.flavour' => 'nullable|string|max:100',
            'options.*.size' => 'nullable|string|max:100',
            'options.*.weight' => 'nullable|string|max:100',
            'options.*.selling_price' => 'nullable|numeric|min:0|max:' . Limits::PRICE,
            'options.*.original_price' => 'nullable|numeric|min:0|max:' . Limits::PRICE,
            'options.*.stock_quantity' => 'nullable|integer|min:0|max:' . Limits::STOCK,
            'options.*.low_stock_threshold' => 'nullable|integer|min:0|max:' . Limits::STOCK,
            'options.*.is_active' => 'nullable|boolean',
        ])->validate();

        $keepIds = [];

        foreach (array_values($variantsData) as $index => $item) {
            $label = trim((string) ($item['label'] ?? ''));
            $price = $item['selling_price'] ?? null;
            $mrp = $item['original_price'] ?? null;
            if ($label === '' || !is_numeric($price) || $price < 0) {
                throw ValidationException::withMessages([
                    'variants' => ['Option ' . ($index + 1) . ' needs a name and a price.'],
                ]);
            }

            $variant = !empty($item['id'])
                ? ProductVariant::where('product_id', $product->id)->find($item['id'])
                : null;
            $isNew = $variant === null;
            $variant ??= new ProductVariant(['product_id' => $product->id]);

            $sku = trim((string) ($item['sku'] ?? '')) ?: ($variant->sku ?? $this->uniqueSku("{$product->sku} {$label}", ''));
            if (ProductVariant::withTrashed()->where('sku', $sku)->when(!$isNew, fn ($q) => $q->whereKeyNot($variant->id))->exists()) {
                throw ValidationException::withMessages([
                    'variants' => ["The code \"{$sku}\" is already used. Please choose another for {$label}."],
                ]);
            }

            $variant->fill([
                'sku' => $sku,
                'label' => $label,
                'flavour' => $item['flavour'] ?? $variant->flavour,
                'size' => $item['size'] ?? $variant->size,
                'weight' => $item['weight'] ?? $variant->weight,
                'selling_price' => $price,
                'original_price' => is_numeric($mrp) ? $mrp : null,
                'low_stock_threshold' => (int) ($item['low_stock_threshold'] ?? $variant->low_stock_threshold ?? $product->low_stock_threshold),
                'is_active' => (bool) ($item['is_active'] ?? $variant->is_active ?? true),
            ])->save();
            $keepIds[] = $variant->id;

            if (isset($item['stock_quantity']) && is_numeric($item['stock_quantity'])) {
                $this->setStock($product, $variant, (int) $item['stock_quantity'], $isNew ? 'Opening stock' : 'Changed in product form');
            }
        }

        $removed = $product->variants()->whereNotIn('id', $keepIds)->get();
        foreach ($removed as $variant) {
            if ($variant->reserved_quantity > 0) {
                throw ValidationException::withMessages([
                    'variants' => ["{$variant->label} is part of an open order. Finish or cancel that order first."],
                ]);
            }
            $variant->delete();
        }

        // The product's own price is what shop filters, sorting and "From ₹" use
        $cheapest = $product->variants()->where('is_active', true)->orderBy('selling_price')->first();
        if ($cheapest) {
            $product->update([
                'selling_price' => $cheapest->selling_price,
                'original_price' => $cheapest->original_price,
            ]);
        }
    }

    private function setStock(Product $product, ?ProductVariant $variant, int $quantity, string $reason): void
    {
        $current = (int) ($variant ? $variant->newQuery()->whereKey($variant->id)->value('stock_quantity') : $product->newQuery()->whereKey($product->id)->value('stock_quantity'));

        if ($quantity !== $current) {
            $this->inventoryService->adjustStock($product, $variant, 'correction', $quantity, $reason, request()->user()?->id);
        }
    }

    private function uniqueSku(string $text, string $prefix = 'MF-'): string
    {
        $base = $prefix . Str::limit(Str::upper(Str::slug($text)) ?: 'ITEM', 60, '');
        $sku = $base;
        for ($n = 2; Product::withTrashed()->where('sku', $sku)->exists() || ProductVariant::withTrashed()->where('sku', $sku)->exists(); $n++) {
            $sku = "{$base}-{$n}";
        }

        return $sku;
    }

    private function defaultThreshold(): int
    {
        return (int) StoreSetting::getValue('default_low_stock_threshold', '5');
    }
}
