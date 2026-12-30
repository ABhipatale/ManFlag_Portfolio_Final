<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\Order;
use App\Services\SalesMetricsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CustomerController extends Controller
{
    public function index(Request $request, SalesMetricsService $sales): JsonResponse
    {
        $search = trim((string) $request->query('search', ''));
        $due = Order::withDue()->selectRaw('COALESCE(SUM(total_amount - paid_amount), 0)')
            ->whereColumn('orders.customer_id', 'customers.id');

        $customers = Customer::query()
            ->select('customers.*')
            ->selectSub($due, 'total_due')
            ->when($search, fn ($q) => $q->where(fn ($w) => $w
                ->where('name', 'like', "%{$search}%")
                ->orWhere('phone', 'like', "%{$search}%")
                ->orWhere('email', 'like', "%{$search}%")))
            ->when($request->boolean('has_due'), fn ($q) => $q->whereHas('orders', fn ($o) => $o->withDue()))
            ->withCount('orders')
            ->withCount(['orders as completed_orders_count' => fn ($q) => $q->where('order_status', Order::STATUS_COMPLETED)])
            ->withSum(['orders as total_purchase_value' => fn ($q) => $q->where('order_status', Order::STATUS_COMPLETED)], 'total_amount')
            ->withMax('orders as last_order_date', 'created_at')
            ->orderByDesc($request->boolean('has_due') ? 'total_due' : 'customers.updated_at')
            ->paginate(20);

        return response()->json([
            'success' => true,
            'data' => $customers,
            'stats' => [
                'total' => Customer::count(),
                'repeat' => Customer::has('orders', '>', 1)->count(),
                'with_due' => Customer::whereHas('orders', fn ($o) => $o->withDue())->count(),
                'total_due' => $sales->outstanding(),
            ],
        ]);
    }

    public function show(Customer $customer): JsonResponse
    {
        $customer->load([
            'orders' => fn ($q) => $q->with('items')->latest(),
            'inquiries' => fn ($q) => $q->latest(),
        ]);
        $customer->setAttribute('total_due', round((float) $customer->orders()->reorder()->withDue()
            ->sum(DB::raw('total_amount - paid_amount')), 2));

        return response()->json(['success' => true, 'data' => $customer]);
    }

    public function update(Request $request, Customer $customer): JsonResponse
    {
        $customer->update($request->validate([
            'name' => 'sometimes|required|string|max:255',
            'email' => 'nullable|email|max:255',
            'notes' => 'nullable|string|max:1500',
        ]));

        return response()->json(['success' => true, 'message' => 'Customer saved.', 'data' => $customer]);
    }

    /** Fill in the name while the owner types a mobile number at the counter. */
    public function lookup(Request $request): JsonResponse
    {
        $phone = Customer::normalizePhone((string) $request->query('phone', ''));

        return response()->json([
            'success' => true,
            'data' => strlen($phone) === 10 ? Customer::where('phone', $phone)->first(['id', 'name', 'phone']) : null,
        ]);
    }
}
