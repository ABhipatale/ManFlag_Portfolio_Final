<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Inquiry;
use App\Models\Order;
use App\Services\OrderService;
use App\Support\Limits;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class InquiryController extends Controller
{
    public function __construct(
        private readonly OrderService $orderService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = Inquiry::with(['product:id,name,slug', 'variant:id,label', 'convertedOrder:id,order_number', 'customer:id,email'])->latest()->latest('id');

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        if ($search = trim((string) $request->query('search', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('inquiry_number', 'like', "%{$search}%")
                    ->orWhere('customer_name', 'like', "%{$search}%")
                    ->orWhere('customer_phone', 'like', "%{$search}%")
                    ->orWhere('product_name', 'like', "%{$search}%");
            });
        }

        return response()->json([
            'success' => true,
            'data' => $query->paginate(20),
            'counts' => (object) Inquiry::selectRaw('status, COUNT(*) as total')->groupBy('status')->pluck('total', 'status')->all(),
        ]);
    }

    public function show(Inquiry $inquiry): JsonResponse
    {
        $inquiry->load(['product:id,name,slug,selling_price,stock_quantity', 'variant', 'convertedOrder:id,order_number,order_status']);

        return response()->json([
            'success' => true,
            'data' => $inquiry,
        ]);
    }

    public function update(Request $request, Inquiry $inquiry): JsonResponse
    {
        $validated = $request->validate([
            'status' => 'sometimes|in:new,contacted,interested,converted,closed',
            'internal_note' => 'nullable|string|max:1500',
        ]);

        $inquiry->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Inquiry updated.',
            'data' => $inquiry,
        ]);
    }

    public function convertToOrder(Request $request, Inquiry $inquiry): JsonResponse
    {
        if ($inquiry->converted_order_id) {
            return response()->json([
                'success' => false,
                'message' => 'This inquiry has already been converted to an order.',
            ], 422);
        }

        $validated = $request->validate([
            'items' => 'required|array|min:1|max:' . Limits::ORDER_LINES,
            'items.*.product_id' => 'required|integer|exists:products,id',
            'items.*.product_variant_id' => 'nullable|integer|exists:product_variants,id',
            'items.*.quantity' => 'required|integer|min:1|max:50',
            'customer_note' => 'nullable|string|max:1000',
        ]);

        $order = $this->orderService->createOrder(
            [
                'customer_name' => $inquiry->customer_name,
                'customer_phone' => $inquiry->customer_phone,
                'pickup_method' => 'gym_pickup',
                'customer_note' => $validated['customer_note'] ?? "Converted from inquiry {$inquiry->inquiry_number}",
                'items' => $validated['items'],
            ],
            $inquiry->id,
            $request->user()->id,
            Order::SOURCE_STAFF
        );

        return response()->json([
            'success' => true,
            'message' => 'Inquiry converted to order successfully.',
            'data' => $order,
        ], 201);
    }
}
