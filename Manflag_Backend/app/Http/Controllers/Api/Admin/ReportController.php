<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Product;
use App\Services\SalesMetricsService;
use App\Services\StockSummaryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    public function __construct(
        private readonly SalesMetricsService $sales,
        private readonly StockSummaryService $stock
    ) {}

    public function index(Request $request): JsonResponse
    {
        [$from, $to] = $this->period($request);

        $orders = Order::whereBetween('created_at', [$from, $to]);
        $statusCounts = (clone $orders)
            ->selectRaw('order_status, COUNT(*) as total')
            ->groupBy('order_status')
            ->pluck('total', 'order_status');

        $soldProductIds = $this->sales->bestSelling($from, $to, PHP_INT_MAX)->pluck('product_id')->filter();
        $stock = $this->stock->rows();
        $alerts = $this->stock->alerts($stock);

        return response()->json([
            'success' => true,
            'data' => [
                'range' => $request->query('range', 'month'),
                'from' => $from->toDateString(),
                'to' => $to->toDateString(),
                'orders' => [
                    'total' => (int) $statusCounts->sum(),
                    'pending' => (int) $statusCounts->get(Order::STATUS_PENDING, 0),
                    'confirmed' => (int) $statusCounts->get(Order::STATUS_CONFIRMED, 0),
                    'ready' => (int) $statusCounts->get(Order::STATUS_READY, 0),
                    'completed' => (int) $statusCounts->get(Order::STATUS_COMPLETED, 0),
                    'cancelled' => (int) $statusCounts->get(Order::STATUS_CANCELLED, 0),
                    'order_value' => round((float) (clone $orders)->where('order_status', '!=', Order::STATUS_CANCELLED)->sum('total_amount'), 2),
                    'completed_value' => round((float) (clone $orders)->where('order_status', Order::STATUS_COMPLETED)->sum('total_amount'), 2),
                    'counter' => (clone $orders)->where('source', Order::SOURCE_COUNTER)->count(),
                ],
                'sales' => [
                    'paid_revenue' => $this->sales->netCollected($from, $to),
                    'refunded' => $this->sales->refunded($from, $to),
                    'by_method' => (object) $this->sales->collectedByMethod($from, $to),
                    'outstanding_payments' => $this->sales->outstanding(),
                    'daily' => $this->sales->daily($from, $to),
                ],
                'products' => [
                    'best_selling' => $this->sales->bestSelling($from, $to, 10),
                    'slow_moving' => Product::where('is_active', true)
                        ->whereNotIn('id', $soldProductIds)
                        ->with('variants')->orderBy('name')->limit(10)->get(),
                    'low_stock_count' => $alerts->where('status', StockSummaryService::LOW)->count(),
                    'out_of_stock_count' => $alerts->where('status', StockSummaryService::OUT)->count(),
                    'stock_units' => (int) $stock->sum('stock_quantity'),
                    'stock_value' => round((float) $stock->sum(fn ($r) => $r['stock_quantity'] * (float) $r['selling_price']), 2),
                ],
            ],
        ]);
    }

    /** Sales and orders follow the chosen period; stock is always the current state. */
    public function exportCsv(Request $request, string $type): StreamedResponse
    {
        [$from, $to] = $this->period($request);
        $name = $type === 'products'
            ? 'manflag-stock-' . now()->toDateString()
            : "manflag-{$type}-{$from->toDateString()}-to-{$to->toDateString()}";

        return response()->streamDownload(function () use ($type, $from, $to) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF"); // lets Excel read ₹ and Marathi names correctly
            $write = fn (array $row) => fputcsv($out, array_map($this->safeCell(...), $row));

            if ($type === 'orders') {
                $write(['Order Number', 'Date', 'Source', 'Customer', 'Phone', 'Items', 'Order Status', 'Payment Status', 'Discount (INR)', 'Total (INR)', 'Paid (INR)']);
                Order::with('items')->whereBetween('created_at', [$from, $to])->orderBy('id')->chunk(200, fn ($orders) => $orders->each(fn ($o) => $write([
                    $o->order_number,
                    $o->created_at?->toDateTimeString(),
                    $o->source,
                    $o->customer_name,
                    $o->customer_phone,
                    $o->items->map(fn ($i) => $i->product_name . ($i->variant_label ? " ({$i->variant_label})" : '') . " x{$i->quantity}")->implode('; '),
                    $o->order_status,
                    $o->payment_status,
                    $o->discount_amount,
                    $o->total_amount,
                    $o->paid_amount,
                ])));
            } elseif ($type === 'products') {
                $write(['SKU', 'Product', 'Option', 'Category', 'Selling Price', 'In Shop', 'Reserved', 'Available', 'Status', 'On Website']);
                $this->stock->rows()->each(fn ($r) => $write([
                    $r['sku'], $r['product_name'], $r['variant_label'], $r['category_name'], $r['selling_price'],
                    $r['stock_quantity'], $r['reserved_quantity'], $r['available_stock'], $r['status'], $r['is_active'] ? 'Yes' : 'No',
                ]));
            } else {
                $write(['Date', 'Order #', 'Customer', 'Type', 'Method', 'Amount (INR)', 'Reference']);
                Payment::with('order:id,order_number,customer_name')->whereBetween('paid_at', [$from, $to])->orderBy('id')->chunk(200, fn ($payments) => $payments->each(fn ($p) => $write([
                    $p->paid_at?->toDateTimeString(),
                    $p->order?->order_number,
                    $p->order?->customer_name,
                    $p->type,
                    $p->method,
                    $p->type === 'refund' ? '-' . $p->amount : $p->amount,
                    $p->reference,
                ])));
            }

            fclose($out);
        }, $name . '.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /** @return array{0: Carbon, 1: Carbon} */
    private function period(Request $request): array
    {
        $request->validate([
            'range' => 'nullable|in:today,yesterday,week,month,last_month,custom',
            'from' => 'nullable|required_if:range,custom|date',
            'to' => 'nullable|required_if:range,custom|date|after_or_equal:from',
        ]);

        $now = Carbon::now();

        return match ($request->query('range', 'month')) {
            'today' => [$now->copy()->startOfDay(), $now->copy()->endOfDay()],
            'yesterday' => [$now->copy()->subDay()->startOfDay(), $now->copy()->subDay()->endOfDay()],
            'week' => [$now->copy()->subDays(6)->startOfDay(), $now->copy()->endOfDay()],
            'last_month' => [$now->copy()->subMonthNoOverflow()->startOfMonth(), $now->copy()->subMonthNoOverflow()->endOfMonth()],
            'custom' => [Carbon::parse($request->query('from'))->startOfDay(), Carbon::parse($request->query('to'))->endOfDay()],
            default => [$now->copy()->startOfMonth(), $now->copy()->endOfDay()],
        };
    }

    /**
     * Names and notes come from the public checkout. A cell starting with = + - @ would run as a
     * formula when the owner opens the file in Excel, so it is turned into plain text.
     */
    private function safeCell(mixed $value): string
    {
        $text = (string) $value;

        return !is_numeric($text) && preg_match('/^[=+\-@\t\r]/', $text) ? "'" . $text : $text;
    }
}
