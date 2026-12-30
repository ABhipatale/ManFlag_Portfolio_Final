<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\OrderService;
use App\Support\Limits;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OrderController extends Controller
{
    public function __construct(
        private readonly OrderService $orderService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = Order::with('items')->withCount('items')->latest()->latest('id');

        if ($search = trim((string) $request->query('search', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('order_number', 'like', "%{$search}%")
                    ->orWhere('customer_name', 'like', "%{$search}%")
                    ->orWhere('customer_phone', 'like', "%{$search}%")
                    ->orWhereHas('items', fn ($i) => $i->where('product_name', 'like', "%{$search}%"));
            });
        }

        if ($status = $request->query('order_status')) {
            $query->whereIn('order_status', $status === 'open'
                ? [Order::STATUS_PENDING, Order::STATUS_CONFIRMED, Order::STATUS_READY]
                : [$status]);
        }

        if ($request->boolean('has_due')) {
            $query->withDue();
        }

        if ($paymentStatus = $request->query('payment_status')) {
            $query->where('payment_status', $paymentStatus);
        }

        $perPage = min(100, max(1, (int) $request->query('per_page', 15)));

        $counts = Order::selectRaw('order_status, COUNT(*) as total')->groupBy('order_status')->pluck('total', 'order_status');

        return response()->json([
            'success' => true,
            'data' => $query->paginate($perPage),
            'counts' => (object) $counts->all(),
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
            'items' => 'required|array|min:1|max:' . Limits::ORDER_LINES,
            'items.*.product_id' => 'required|integer|exists:products,id',
            'items.*.product_variant_id' => 'nullable|integer|exists:product_variants,id',
            'items.*.quantity' => 'required|integer|min:1|max:50',
            'discount_amount' => 'nullable|numeric|min:0',
            'client_ref' => 'nullable|string|max:64',
        ]);

        $order = $this->orderService->createOrder(
            $validated,
            $validated['created_from_inquiry_id'] ?? null,
            $request->user()->id,
            Order::SOURCE_STAFF
        );

        return response()->json([
            'success' => true,
            'message' => 'Order created successfully.',
            'data' => $order,
        ], 201);
    }

    public function counterSale(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'customer_name' => 'nullable|string|max:255',
            'customer_phone' => 'nullable|string|max:20',
            'customer_note' => 'nullable|string|max:1000',
            'items' => 'required|array|min:1|max:' . Limits::ORDER_LINES,
            'items.*.product_id' => 'required|integer|exists:products,id',
            'items.*.product_variant_id' => 'nullable|integer|exists:product_variants,id',
            'items.*.quantity' => 'required|integer|min:1|max:500',
            'discount_amount' => 'nullable|numeric|min:0',
            'payment_method' => 'required|in:cash,upi,card,other,later',
            'amount_received' => 'nullable|numeric|min:0',
            'reference' => 'nullable|string|max:100',
            'client_ref' => 'nullable|string|max:64',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Sale completed.',
            'data' => $this->orderService->sellAtCounter($validated, $request->user()->id),
        ], 201);
    }

    public function handOver(Request $request, Order $order): JsonResponse
    {
        $validated = $request->validate([
            'amount' => 'nullable|numeric|min:0',
            'method' => 'required_with:amount|in:cash,upi,card,other',
            'reference' => 'nullable|string|max:100',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Order handed over.',
            'data' => $this->orderService->handOver($order, $validated, $request->user()->id, 'Collected by customer'),
        ]);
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
