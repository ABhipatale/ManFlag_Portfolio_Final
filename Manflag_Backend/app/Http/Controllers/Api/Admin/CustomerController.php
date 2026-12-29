<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CustomerController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $search = trim((string) $request->query('search', ''));

        $customers = Customer::query()
            ->when($search, function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            })
            ->withCount('orders')
            ->withCount(['orders as completed_orders_count' => fn ($q) => $q->where('order_status', Order::STATUS_COMPLETED)])
            ->withSum(['orders as total_purchase_value' => fn ($q) => $q->where('order_status', Order::STATUS_COMPLETED)], 'total_amount')
            ->withMax('orders as last_order_date', 'created_at')
            ->latest()
            ->paginate(20);

        return response()->json([
            'success' => true,
            'data' => $customers,
        ]);
    }

    public function show(Customer $customer): JsonResponse
    {
        $customer->load([
            'orders' => fn ($q) => $q->with('items')->latest(),
            'inquiries' => fn ($q) => $q->latest(),
        ]);

        return response()->json([
            'success' => true,
            'data' => $customer,
        ]);
    }
}
