<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Inquiry;
use App\Models\Order;
use App\Models\Product;
use App\Services\SalesMetricsService;
use App\Services\StockSummaryService;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    public function __construct(
        private readonly SalesMetricsService $sales,
        private readonly StockSummaryService $stock
    ) {}

    public function index(): JsonResponse
    {
        $now = now();
        $today = $now->copy()->startOfDay();
        $month = $now->copy()->startOfMonth();

        $statusCounts = $this->statusCounts();
        $alerts = $this->stock->alerts();
        $byMethod = $this->sales->collectedByMethod($today, $now);

        return response()->json([
            'success' => true,
            'data' => [
                'summary' => [
                    'total_products' => Product::count(),
                    'active_products' => Product::where('is_active', true)->count(),
                    'out_of_stock_products' => $alerts->where('status', StockSummaryService::OUT)->count(),
                    'low_stock_products' => $alerts->where('status', StockSummaryService::LOW)->count(),
                    'total_orders' => (int) $statusCounts->sum(),
                    'pending_orders' => (int) $statusCounts->get(Order::STATUS_PENDING, 0),
                    'ready_orders' => (int) $statusCounts->get(Order::STATUS_READY, 0),
                    'completed_orders' => (int) $statusCounts->get(Order::STATUS_COMPLETED, 0),
                    'cancelled_orders' => (int) $statusCounts->get(Order::STATUS_CANCELLED, 0),
                    'today_orders' => Order::where('created_at', '>=', $today)
                        ->where('order_status', '!=', Order::STATUS_CANCELLED)->count(),
                    'order_value' => round((float) Order::where('order_status', '!=', Order::STATUS_CANCELLED)->sum('total_amount'), 2),
                    'total_paid_revenue' => $this->sales->netCollected(),
                    'pending_payment' => $this->sales->outstanding(),
                    'today_sales' => round(array_sum($byMethod), 2),
                    'monthly_sales' => $this->sales->netCollected($month, $now),
                    'total_inquiries' => Inquiry::count(),
                    'new_inquiries' => Inquiry::where('status', Inquiry::STATUS_NEW)->count(),
                ],
                'today_by_method' => (object) $byMethod,
                // Orders that need the owner now, oldest first
                'action_orders' => Order::with('items')
                    ->whereIn('order_status', [Order::STATUS_PENDING, Order::STATUS_CONFIRMED, Order::STATUS_READY])
                    ->oldest()->limit(8)->get(),
                'open_inquiries' => Inquiry::where('status', Inquiry::STATUS_NEW)->oldest()->limit(5)->get(),
                'recent_orders' => Order::withCount('items')->latest()->latest('id')->limit(6)->get(),
                'low_stock_alerts' => $alerts->take(6)->values(),
                'best_selling' => $this->sales->bestSelling(null, null, 5),
                'orders_by_status' => $statusCounts,
                'daily_sales' => $this->sales->daily($now->copy()->subDays(13)->startOfDay(), $now),
            ],
        ]);
    }

    /** Small payload the admin polls for menu badges and new-order alerts. */
    public function badges(): JsonResponse
    {
        $statusCounts = $this->statusCounts();

        return response()->json([
            'success' => true,
            'data' => [
                'pending_orders' => (int) $statusCounts->get(Order::STATUS_PENDING, 0),
                'ready_orders' => (int) $statusCounts->get(Order::STATUS_READY, 0),
                'new_inquiries' => Inquiry::where('status', Inquiry::STATUS_NEW)->count(),
                'stock_alerts' => $this->stock->alerts()->count(),
                'latest_online_order_id' => (int) Order::where('source', Order::SOURCE_ONLINE)->max('id'),
                'latest_inquiry_id' => (int) Inquiry::max('id'),
            ],
        ]);
    }

    private function statusCounts()
    {
        return Order::selectRaw('order_status, COUNT(*) as total')->groupBy('order_status')->pluck('total', 'order_status');
    }
}
