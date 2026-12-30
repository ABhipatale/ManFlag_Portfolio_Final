<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\InventoryTransaction;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Services\InventoryService;
use App\Services\StockSummaryService;
use App\Support\Limits;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class InventoryController extends Controller
{
    public function __construct(
        private readonly InventoryService $inventoryService,
        private readonly StockSummaryService $stockSummary
    ) {}

    public function index(Request $request): JsonResponse
    {
        $rows = $this->stockSummary->rows(trim((string) $request->query('search', '')));
        $filter = $request->query('filter', 'all');

        return response()->json([
            'success' => true,
            'data' => ($filter === 'all' ? $rows : $rows->where('status', $filter))->values(),
            'stats' => [
                'total' => $rows->count(),
                'units' => (int) $rows->sum('stock_quantity'),
                'reserved' => (int) $rows->sum('reserved_quantity'),
                'low' => $rows->where('status', StockSummaryService::LOW)->count(),
                'out' => $rows->where('status', StockSummaryService::OUT)->count(),
            ],
        ]);
    }

    public function adjust(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'product_id' => 'required|integer|exists:products,id',
            'product_variant_id' => 'nullable|integer|exists:product_variants,id',
            'type' => 'required|in:restock,manual_add,manual_reduce,correction,damaged,expired,return_restore',
            'quantity' => 'required|integer|max:' . Limits::STOCK,
            'reason' => 'nullable|string|max:255',
        ]);

        $product = Product::findOrFail($validated['product_id']);
        $variant = !empty($validated['product_variant_id'])
            ? ProductVariant::where('product_id', $product->id)->findOrFail($validated['product_variant_id'])
            : null;

        if ($product->has_variants && !$variant) {
            throw ValidationException::withMessages([
                'product_variant_id' => ['Choose which option of this product to update.'],
            ]);
        }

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
        ])->latest()->latest('id');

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
