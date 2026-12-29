<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Inquiry;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Payment;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function index(): JsonResponse
    {
        $tz = config('app.timezone', 'Asia/Kolkata');
        $todayStart = now($tz)->startOfDay()->utc();
        $monthStart = now($tz)->startOfMonth()->utc();

        $products = Product::with(['variants', 'category:id,name'])->get();
        $totalProducts = $products->count();
        $activeProducts = $products->where('is_active', true)->count();

        $outOfStockProducts = $products->filter(fn ($p) => $p->available_stock <= 0)->values();
        $lowStockProducts = $products->filter(fn ($p) => $p->available_stock > 0 && $p->available_stock <= $p->low_stock_threshold)->values();

        $totalOrders = Order::count();
        $pendingOrders = Order::where('order_status', Order::STATUS_PENDING)->count();
        $completedOrders = Order::where('order_status', Order::STATUS_COMPLETED)->count();
        $cancelledOrders = Order::where('order_status', Order::STATUS_CANCELLED)->count();
        $todayOrders = Order::where('created_at', '>=', $todayStart)->count();

        $nonCancelledOrderValue = (float) Order::where('order_status', '!=', Order::STATUS_CANCELLED)->sum('total_amount');
        $paidPayments = (float) Payment::where('type', 'payment')->sum('amount');
        $refundedPayments = (float) Payment::where('type', 'refund')->sum('amount');
        $totalPaidRevenue = max(0, round($paidPayments - $refundedPayments, 2));

        $todayPaid = (float) Payment::where('type', 'payment')->where('paid_at', '>=', $todayStart)->sum('amount')
            - (float) Payment::where('type', 'refund')->where('paid_at', '>=', $todayStart)->sum('amount');
        $monthlyPaid = (float) Payment::where('type', 'payment')->where('paid_at', '>=', $monthStart)->sum('amount')
            - (float) Payment::where('type', 'refund')->where('paid_at', '>=', $monthStart)->sum('amount');

        $pendingPayment = max(0, round(
            (float) Order::where('order_status', '!=', Order::STATUS_CANCELLED)
                ->whereIn('payment_status', [Order::PAYMENT_UNPAID, Order::PAYMENT_PARTIAL])
                ->selectRaw('COALESCE(SUM(total_amount - paid_amount), 0) as due')
                ->value('due'),
            2
        ));

        $totalInquiries = Inquiry::count();
        $newInquiries = Inquiry::where('status', Inquiry::STATUS_NEW)->count();

        $recentOrders = Order::withCount('items')
            ->latest()
            ->limit(6)
            ->get();

        $recentInquiries = Inquiry::latest()->limit(6)->get();

        $bestSelling = OrderItem::query()
            ->whereHas('order', fn ($q) => $q->where('order_status', '!=', Order::STATUS_CANCELLED))
            ->select(
                'product_id',
                'product_name',
                DB::raw('SUM(quantity) as units_sold'),
                DB::raw('SUM(line_total) as total_value')
            )
            ->groupBy('product_id', 'product_name')
            ->orderByDesc('units_sold')
            ->limit(5)
            ->get();

        $ordersByStatus = Order::query()
            ->select('order_status', DB::raw('COUNT(*) as count'))
            ->groupBy('order_status')
            ->pluck('count', 'order_status');

        $dailySales = [];
        for ($i = 13; $i >= 0; $i--) {
            $day = now($tz)->subDays($i);
            $start = $day->copy()->startOfDay()->utc();
            $end = $day->copy()->endOfDay()->utc();
            $paid = (float) Payment::where('type', 'payment')->whereBetween('paid_at', [$start, $end])->sum('amount')
                - (float) Payment::where('type', 'refund')->whereBetween('paid_at', [$start, $end])->sum('amount');
            $dailySales[] = [
                'date' => $day->format('Y-m-d'),
                'label' => $day->format('d M'),
                'sales' => max(0, round($paid, 2)),
                'orders' => Order::whereBetween('created_at', [$start, $end])->count(),
            ];
        }

        return response()->json([
            'success' => true,
            'data' => [
                'summary' => [
                    'total_products' => $totalProducts,
                    'active_products' => $activeProducts,
                    'out_of_stock_products' => $outOfStockProducts->count(),
                    'low_stock_products' => $lowStockProducts->count(),
                    'total_orders' => $totalOrders,
                    'pending_orders' => $pendingOrders,
                    'completed_orders' => $completedOrders,
                    'cancelled_orders' => $cancelledOrders,
                    'today_orders' => $todayOrders,
                    'order_value' => round($nonCancelledOrderValue, 2),
                    'total_paid_revenue' => $totalPaidRevenue,
                    'pending_payment' => $pendingPayment,
                    'today_sales' => max(0, round($todayPaid, 2)),
                    'monthly_sales' => max(0, round($monthlyPaid, 2)),
                    'total_inquiries' => $totalInquiries,
                    'new_inquiries' => $newInquiries,
                ],
                'recent_orders' => $recentOrders,
                'recent_inquiries' => $recentInquiries,
                'low_stock_alerts' => $lowStockProducts->merge($outOfStockProducts)->take(8)->values(),
                'best_selling' => $bestSelling,
                'orders_by_status' => $ordersByStatus,
                'daily_sales' => $dailySales,
            ],
        ]);
    }
}
