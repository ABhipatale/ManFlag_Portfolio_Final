<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\ProductVariant;
use App\Services\ImageUploadService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ProductController extends Controller
{
    public function __construct(
        private readonly ImageUploadService $imageUploadService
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

        if ($request->filled('status')) {
            $query->where('is_active', $request->query('status') === 'active');
        }

        if ($stock = $request->query('stock')) {
            if ($stock === 'out_of_stock') {
                $query->whereRaw('(stock_quantity - reserved_quantity) <= 0')->where('has_variants', false);
            } elseif ($stock === 'low_stock') {
                $query->whereRaw('(stock_quantity - reserved_quantity) > 0 AND (stock_quantity - reserved_quantity) <= low_stock_threshold')
                    ->where('has_variants', false);
            }
        }

        $perPage = min(100, max(1, (int) $request->query('per_page', 15)));
        $paginated = $query->latest()->paginate($perPage);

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
            'sku' => 'required|string|max:100|unique:products,sku',
            'brand' => 'nullable|string|max:255',
            'short_description' => 'nullable|string|max:500',
            'description' => 'nullable|string',
            'selling_price' => 'required|numeric|min:0',
            'original_price' => 'nullable|numeric|min:0',
            'stock_quantity' => 'nullable|integer|min:0',
            'low_stock_threshold' => 'nullable|integer|min:0',
            'has_variants' => 'nullable|boolean',
            'weight' => 'nullable|string|max:100',
            'serving_size' => 'nullable|string|max:100',
            'product_type' => 'nullable|string|max:100',
            'manufacturer' => 'nullable|string|max:255',
            'expiry_date' => 'nullable|date',
            'specifications' => 'nullable',
            'is_active' => 'nullable|boolean',
            'is_featured' => 'nullable|boolean',
            'display_order' => 'nullable|integer|min:0',
            'is_visible' => 'nullable|boolean',
            'variants' => 'nullable',
            'images' => 'nullable|array|max:8',
            'images.*' => 'image|mimes:jpg,jpeg,png,webp|max:4096',
        ]);

        $product = DB::transaction(function () use ($request, $validated) {
            $slug = !empty($validated['slug']) ? Str::slug($validated['slug']) : Str::slug($validated['name']);
            $base = $slug;
            $counter = 1;
            while (Product::withTrashed()->where('slug', $slug)->exists()) {
                $slug = "{$base}-{$counter}";
                $counter++;
            }

            $specs = $this->parseJsonField($validated['specifications'] ?? null);
            $variantsData = $this->parseJsonField($validated['variants'] ?? null);
            $hasVariants = (bool) ($validated['has_variants'] ?? (!empty($variantsData)));

            $product = Product::create([
                'category_id' => $validated['category_id'],
                'name' => $validated['name'],
                'slug' => $slug,
                'sku' => $validated['sku'],
                'brand' => $validated['brand'] ?? null,
                'short_description' => $validated['short_description'] ?? null,
                'description' => $validated['description'] ?? null,
                'selling_price' => $validated['selling_price'],
                'original_price' => $validated['original_price'] ?? null,
                'stock_quantity' => $validated['stock_quantity'] ?? 0,
                'low_stock_threshold' => $validated['low_stock_threshold'] ?? 5,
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

            if ($hasVariants && is_array($variantsData)) {
                $this->syncVariants($product, $variantsData);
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

            return $product->load(['category:id,name,slug', 'images', 'variants']);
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
            'description' => 'nullable|string',
            'selling_price' => 'sometimes|required|numeric|min:0',
            'original_price' => 'nullable|numeric|min:0',
            'stock_quantity' => 'sometimes|integer|min:0',
            'low_stock_threshold' => 'sometimes|integer|min:0',
            'has_variants' => 'sometimes|boolean',
            'weight' => 'nullable|string|max:100',
            'serving_size' => 'nullable|string|max:100',
            'product_type' => 'nullable|string|max:100',
            'manufacturer' => 'nullable|string|max:255',
            'expiry_date' => 'nullable|date',
            'specifications' => 'nullable',
            'is_active' => 'sometimes|boolean',
            'is_featured' => 'sometimes|boolean',
            'display_order' => 'sometimes|integer|min:0',
            'is_visible' => 'sometimes|boolean',
            'variants' => 'nullable',
            'images' => 'nullable|array|max:8',
            'images.*' => 'image|mimes:jpg,jpeg,png,webp|max:4096',
        ]);

        $updated = DB::transaction(function () use ($request, $validated, $product) {
            $fields = [
                'category_id', 'name', 'sku', 'brand', 'short_description',
                'description', 'selling_price', 'original_price', 'stock_quantity',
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
                $product->slug = Str::slug($validated['slug']);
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

            return $product->load(['category:id,name,slug', 'images', 'variants']);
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

    private function syncVariants(Product $product, array $variantsData): void
    {
        $keepIds = [];

        foreach ($variantsData as $item) {
            if (empty($item['label']) || empty($item['sku']) || !isset($item['selling_price'])) {
                continue;
            }

            if (!empty($item['id'])) {
                $variant = ProductVariant::where('product_id', $product->id)->find($item['id']);
                if ($variant) {
                    $variant->update([
                        'sku' => $item['sku'],
                        'label' => $item['label'],
                        'flavour' => $item['flavour'] ?? null,
                        'size' => $item['size'] ?? null,
                        'weight' => $item['weight'] ?? null,
                        'selling_price' => $item['selling_price'],
                        'original_price' => $item['original_price'] ?? null,
                        'stock_quantity' => (int) ($item['stock_quantity'] ?? $variant->stock_quantity),
                        'low_stock_threshold' => (int) ($item['low_stock_threshold'] ?? $variant->low_stock_threshold),
                        'is_active' => array_key_exists('is_active', $item) ? (bool) $item['is_active'] : true,
                    ]);
                    $keepIds[] = $variant->id;
                    continue;
                }
            }

            $created = $product->variants()->create([
                'sku' => $item['sku'],
                'label' => $item['label'],
                'flavour' => $item['flavour'] ?? null,
                'size' => $item['size'] ?? null,
                'weight' => $item['weight'] ?? null,
                'selling_price' => $item['selling_price'],
                'original_price' => $item['original_price'] ?? null,
                'stock_quantity' => (int) ($item['stock_quantity'] ?? 0),
                'low_stock_threshold' => (int) ($item['low_stock_threshold'] ?? 3),
                'is_active' => array_key_exists('is_active', $item) ? (bool) $item['is_active'] : true,
            ]);
            $keepIds[] = $created->id;
        }

        $product->variants()->whereNotIn('id', $keepIds)->delete();
    }
}
