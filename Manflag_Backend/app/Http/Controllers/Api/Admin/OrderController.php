<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OrderController extends Controller
{
    public function __construct(
        private readonly OrderService $orderService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = Order::withCount('items')->latest();

        if ($search = trim((string) $request->query('search', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('order_number', 'like', "%{$search}%")
                    ->orWhere('customer_name', 'like', "%{$search}%")
                    ->orWhere('customer_phone', 'like', "%{$search}%");
            });
        }

        if ($status = $request->query('order_status')) {
            $query->where('order_status', $status);
        }

        if ($paymentStatus = $request->query('payment_status')) {
            $query->where('payment_status', $paymentStatus);
        }

        $perPage = min(100, max(1, (int) $request->query('per_page', 15)));

        return response()->json([
            'success' => true,
            'data' => $query->paginate($perPage),
        ]);
    }

    public function show(Order $order): JsonResponse
    {
        $order->load([
            'items',
            'statusHistory.user:id,name',
            'payments.recordedBy:id,name',
            'customer:id,name,phone,email',
        ]);

        return response()->json([
            'success' => true,
            'data' => $order,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'customer_name' => 'required|string|max:255',
            'customer_phone' => 'required|string|min:8|max:20',
            'customer_email' => 'nullable|email|max:255',
            'pickup_method' => 'nullable|in:gym_pickup,contact_for_pickup',
            'customer_note' => 'nullable|string|max:1000',
            'created_from_inquiry_id' => 'nullable|integer|exists:inquiries,id',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|integer|exists:products,id',
            'items.*.product_variant_id' => 'nullable|integer|exists:product_variants,id',
            'items.*.quantity' => 'required|integer|min:1|max:50',
        ]);

        $order = $this->orderService->createOrder(
            $validated,
            $validated['created_from_inquiry_id'] ?? null,
            $request->user()->id
        );

        return response()->json([
            'success' => true,
            'message' => 'Order created successfully.',
            'data' => $order,
        ], 201);
    }

    public function updateStatus(Request $request, Order $order): JsonResponse
    {
        $validated = $request->validate([
            'order_status' => 'required|in:pending_confirmation,confirmed,ready_for_pickup,completed,cancelled',
            'note' => 'nullable|string|max:500',
            'restore_stock' => 'nullable|boolean',
        ]);

        $updated = $this->orderService->updateStatus(
            $order,
            $validated['order_status'],
            $validated['note'] ?? null,
            $request->user()->id,
            (bool) ($validated['restore_stock'] ?? false)
        );

        return response()->json([
            'success' => true,
            'message' => 'Order status updated.',
            'data' => $updated,
        ]);
    }

    public function recordPayment(Request $request, Order $order): JsonResponse
    {
        $validated = $request->validate([
            'amount' => 'required|numeric|min:0.01',
            'method' => 'required|in:cash,upi,card,other',
            'type' => 'nullable|in:payment,refund',
            'reference' => 'nullable|string|max:100',
            'note' => 'nullable|string|max:500',
            'paid_at' => 'nullable|date',
        ]);

        $updated = $this->orderService->recordPayment($order, $validated, $request->user()->id);

        return response()->json([
            'success' => true,
            'message' => 'Payment recorded successfully.',
            'data' => $updated,
        ]);
    }
}
