<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\InventoryTransaction;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Services\InventoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class InventoryController extends Controller
{
    public function __construct(
        private readonly InventoryService $inventoryService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $filter = $request->query('filter', 'all');
        $search = trim((string) $request->query('search', ''));

        $products = Product::with(['category:id,name', 'variants'])
            ->when($search, function ($q) use ($search) {
                $q->where(function ($sq) use ($search) {
                    $sq->where('name', 'like', "%{$search}%")
                        ->orWhere('sku', 'like', "%{$search}%")
                        ->orWhere('brand', 'like', "%{$search}%");
                });
            })
            ->orderBy('name')
            ->get();

        $rows = [];
        foreach ($products as $product) {
            if ($product->has_variants && $product->variants->count() > 0) {
                foreach ($product->variants as $variant) {
                    $available = max(0, $variant->stock_quantity - $variant->reserved_quantity);
                    $status = $available <= 0 ? 'out_of_stock' : ($available <= $variant->low_stock_threshold ? 'low_stock' : 'in_stock');
                    if ($filter !== 'all' && $status !== $filter) {
                        continue;
                    }
                    $rows[] = [
                        'product_id' => $product->id,
                        'product_variant_id' => $variant->id,
                        'product_name' => $product->name,
                        'variant_label' => $variant->label,
                        'sku' => $variant->sku,
                        'category_name' => $product->category?->name,
                        'stock_quantity' => $variant->stock_quantity,
                        'reserved_quantity' => $variant->reserved_quantity,
                        'available_stock' => $available,
                        'low_stock_threshold' => $variant->low_stock_threshold,
                        'status' => $status,
                    ];
                }
            } else {
                $available = max(0, $product->stock_quantity - $product->reserved_quantity);
                $status = $available <= 0 ? 'out_of_stock' : ($available <= $product->low_stock_threshold ? 'low_stock' : 'in_stock');
                if ($filter !== 'all' && $status !== $filter) {
                    continue;
                }
                $rows[] = [
                    'product_id' => $product->id,
                    'product_variant_id' => null,
                    'product_name' => $product->name,
                    'variant_label' => null,
                    'sku' => $product->sku,
                    'category_name' => $product->category?->name,
                    'stock_quantity' => $product->stock_quantity,
                    'reserved_quantity' => $product->reserved_quantity,
                    'available_stock' => $available,
                    'low_stock_threshold' => $product->low_stock_threshold,
                    'status' => $status,
                ];
            }
        }

        return response()->json([
            'success' => true,
            'data' => $rows,
        ]);
    }

    public function adjust(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'product_id' => 'required|integer|exists:products,id',
            'product_variant_id' => 'nullable|integer|exists:product_variants,id',
            'type' => 'required|in:restock,manual_add,manual_reduce,correction,damaged,expired,return_restore',
            'quantity' => 'required|integer',
            'reason' => 'nullable|string|max:255',
        ]);

        $product = Product::findOrFail($validated['product_id']);
        $variant = !empty($validated['product_variant_id'])
            ? ProductVariant::where('product_id', $product->id)->findOrFail($validated['product_variant_id'])
            : null;

        $tx = $this->inventoryService->adjustStock(
            $product,
            $variant,
            $validated['type'],
            (int) $validated['quantity'],
            $validated['reason'] ?? null,
            $request->user()->id
        );

        return response()->json([
            'success' => true,
            'message' => 'Stock updated successfully.',
            'data' => $tx,
        ]);
    }

    public function transactions(Request $request): JsonResponse
    {
        $query = InventoryTransaction::with([
            'product:id,name,sku',
            'variant:id,label,sku',
            'order:id,order_number',
            'user:id,name',
        ])->latest();

        if ($productId = $request->query('product_id')) {
            $query->where('product_id', $productId);
        }

        if ($type = $request->query('type')) {
            $query->where('type', $type);
        }

        return response()->json([
            'success' => true,
            'data' => $query->paginate(25),
        ]);
    }
}
