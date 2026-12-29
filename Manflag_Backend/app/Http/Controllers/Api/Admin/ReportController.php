<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Payment;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $tz = config('app.timezone', 'Asia/Kolkata');
        $range = $request->query('range', 'month');

        if ($range === 'custom' && $request->filled('from') && $request->filled('to')) {
            $start = Carbon::parse($request->query('from'), $tz)->startOfDay()->utc();
            $end = Carbon::parse($request->query('to'), $tz)->endOfDay()->utc();
        } elseif ($range === 'today') {
            $start = now($tz)->startOfDay()->utc();
            $end = now($tz)->endOfDay()->utc();
        } elseif ($range === 'week') {
            $start = now($tz)->subDays(6)->startOfDay()->utc();
            $end = now($tz)->endOfDay()->utc();
        } else {
            $start = now($tz)->startOfMonth()->utc();
            $end = now($tz)->endOfDay()->utc();
        }

        $ordersQuery = Order::whereBetween('created_at', [$start, $end]);
        $totalOrders = (clone $ordersQuery)->count();
        $pendingOrders = (clone $ordersQuery)->where('order_status', Order::STATUS_PENDING)->count();
        $completedOrders = (clone $ordersQuery)->where('order_status', Order::STATUS_COMPLETED)->count();
        $cancelledOrders = (clone $ordersQuery)->where('order_status', Order::STATUS_CANCELLED)->count();
        $orderValue = (float) (clone $ordersQuery)->where('order_status', '!=', Order::STATUS_CANCELLED)->sum('total_amount');

        $paid = (float) Payment::where('type', 'payment')->whereBetween('paid_at', [$start, $end])->sum('amount');
        $refunded = (float) Payment::where('type', 'refund')->whereBetween('paid_at', [$start, $end])->sum('amount');
        $paidRevenue = max(0, round($paid - $refunded, 2));

        $outstanding = max(0, round(
            (float) Order::where('order_status', '!=', Order::STATUS_CANCELLED)
                ->whereIn('payment_status', [Order::PAYMENT_UNPAID, Order::PAYMENT_PARTIAL])
                ->selectRaw('COALESCE(SUM(total_amount - paid_amount), 0) as due')
                ->value('due'),
            2
        ));

        $bestSelling = OrderItem::query()
            ->whereHas('order', fn ($q) => $q->where('order_status', '!=', Order::STATUS_CANCELLED)->whereBetween('created_at', [$start, $end]))
            ->select(
                'product_id',
                'product_name',
                DB::raw('SUM(quantity) as units_sold'),
                DB::raw('SUM(line_total) as total_value')
            )
            ->groupBy('product_id', 'product_name')
            ->orderByDesc('units_sold')
            ->limit(10)
            ->get();

        $soldProductIds = OrderItem::query()
            ->whereHas('order', fn ($q) => $q->where('order_status', '!=', Order::STATUS_CANCELLED)->whereBetween('created_at', [$start, $end]))
            ->pluck('product_id')
            ->filter()
            ->unique()
            ->all();

        $products = Product::with(['category:id,name', 'variants'])->get();
        $slowMoving = $products
            ->filter(fn ($p) => $p->is_active && !in_array($p->id, $soldProductIds, true))
            ->take(10)
            ->values();

        $lowStock = $products->filter(fn ($p) => $p->available_stock > 0 && $p->available_stock <= $p->low_stock_threshold)->values();
        $outOfStock = $products->filter(fn ($p) => $p->available_stock <= 0)->values();

        return response()->json([
            'success' => true,
            'data' => [
                'range' => $range,
                'from' => $start->copy()->timezone($tz)->toDateString(),
                'to' => $end->copy()->timezone($tz)->toDateString(),
                'orders' => [
                    'total' => $totalOrders,
                    'pending' => $pendingOrders,
                    'completed' => $completedOrders,
                    'cancelled' => $cancelledOrders,
                    'order_value' => round($orderValue, 2),
                ],
                'sales' => [
                    'paid_revenue' => $paidRevenue,
                    'refunded' => round($refunded, 2),
                    'outstanding_payments' => $outstanding,
                ],
                'products' => [
                    'best_selling' => $bestSelling,
                    'slow_moving' => $slowMoving,
                    'low_stock_count' => $lowStock->count(),
                    'out_of_stock_count' => $outOfStock->count(),
                    'low_stock' => $lowStock,
                    'out_of_stock' => $outOfStock,
                ],
            ],
        ]);
    }

    public function exportCsv(string $type): StreamedResponse
    {
        $filename = "manflag-{$type}-" . now(config('app.timezone', 'Asia/Kolkata'))->format('Y-m-d') . '.csv';

        return response()->streamDownload(function () use ($type) {
            $out = fopen('php://output', 'w');

            if ($type === 'orders') {
                fputcsv($out, ['Order Number', 'Customer', 'Phone', 'Order Status', 'Payment Status', 'Total (INR)', 'Paid (INR)', 'Date']);
                Order::latest()->chunk(200, function ($orders) use ($out) {
                    foreach ($orders as $order) {
                        fputcsv($out, [
                            $order->order_number,
                            $order->customer_name,
                            $order->customer_phone,
                            $order->order_status,
                            $order->payment_status,
                            $order->total_amount,
                            $order->paid_amount,
                            $order->created_at?->toDateTimeString(),
                        ]);
                    }
                });
            } elseif ($type === 'products') {
                fputcsv($out, ['SKU', 'Product', 'Brand', 'Category', 'Selling Price', 'MRP', 'Available Stock', 'Active']);
                Product::with(['category:id,name', 'variants'])->chunk(200, function ($products) use ($out) {
                    foreach ($products as $p) {
                        fputcsv($out, [
                            $p->sku,
                            $p->name,
                            $p->brand,
                            $p->category?->name,
                            $p->selling_price,
                            $p->original_price,
                            $p->available_stock,
                            $p->is_active ? 'Yes' : 'No',
                        ]);
                    }
                });
            } else {
                fputcsv($out, ['Date', 'Order #', 'Type', 'Method', 'Amount (INR)', 'Reference']);
                Payment::with('order:id,order_number')->latest('paid_at')->chunk(200, function ($payments) use ($out) {
                    foreach ($payments as $pay) {
                        fputcsv($out, [
                            $pay->paid_at?->toDateTimeString(),
                            $pay->order?->order_number,
                            $pay->type,
                            $pay->method,
                            $pay->amount,
                            $pay->reference,
                        ]);
                    }
                });
            }

            fclose($out);
        }, $filename, [
            'Content-Type' => 'text/csv',
        ]);
    }
}
