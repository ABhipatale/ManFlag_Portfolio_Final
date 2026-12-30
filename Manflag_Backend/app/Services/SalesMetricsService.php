<?php

namespace App\Services;

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Payment;
use Carbon\CarbonInterface;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Money and order figures for a period.
 *
 * Timestamps are stored in the app timezone (Asia/Kolkata), so period limits must be passed in that
 * same timezone. Converting them to UTC shifts every "day" by 5.5 hours.
 */
class SalesMetricsService
{
    private const NET_AMOUNT = "COALESCE(SUM(CASE WHEN type = 'refund' THEN -amount ELSE amount END), 0)";

    /** Payments received minus refunds, for all time when no period is given. */
    public function netCollected(?CarbonInterface $from = null, ?CarbonInterface $to = null): float
    {
        return round((float) $this->payments($from, $to)->selectRaw(self::NET_AMOUNT . ' as net')->value('net'), 2);
    }

    public function refunded(CarbonInterface $from, CarbonInterface $to): float
    {
        return round((float) $this->payments($from, $to)->where('type', 'refund')->sum('amount'), 2);
    }

    /** Net amount per payment method, e.g. ['cash' => 1200.0, 'upi' => 899.0]. */
    public function collectedByMethod(CarbonInterface $from, CarbonInterface $to): array
    {
        return $this->payments($from, $to)
            ->selectRaw('method, ' . self::NET_AMOUNT . ' as net')
            ->groupBy('method')
            ->pluck('net', 'method')
            ->map(fn ($net) => round((float) $net, 2))
            ->all();
    }

    /** What customers still owe on orders that were not cancelled. */
    public function outstanding(): float
    {
        return round((float) Order::withDue()->sum(DB::raw('total_amount - paid_amount')), 2);
    }

    public function bestSelling(?CarbonInterface $from, ?CarbonInterface $to, int $limit): Collection
    {
        return OrderItem::query()
            ->whereHas('order', fn ($q) => $q
                ->where('order_status', '!=', Order::STATUS_CANCELLED)
                ->when($from && $to, fn ($w) => $w->whereBetween('created_at', [$from, $to])))
            ->selectRaw('product_id, MAX(product_name) as product_name, SUM(quantity) as units_sold, SUM(line_total) as total_value')
            ->groupBy('product_id')
            ->orderByDesc('units_sold')
            ->limit($limit)
            ->get();
    }

    /** One entry per day, including days without sales. */
    public function daily(CarbonInterface $from, CarbonInterface $to): array
    {
        $sales = $this->payments($from, $to)
            ->selectRaw('DATE(paid_at) as day, ' . self::NET_AMOUNT . ' as net')
            ->groupBy('day')
            ->pluck('net', 'day');

        $orders = Order::whereBetween('created_at', [$from, $to])
            ->where('order_status', '!=', Order::STATUS_CANCELLED)
            ->selectRaw('DATE(created_at) as day, COUNT(*) as total')
            ->groupBy('day')
            ->pluck('total', 'day');

        $days = [];
        for ($day = $from->copy()->startOfDay(); $day->lte($to); $day = $day->copy()->addDay()) {
            $key = $day->format('Y-m-d');
            $days[] = [
                'date' => $key,
                'label' => $day->format('d M'),
                'sales' => round((float) ($sales[$key] ?? 0), 2),
                'orders' => (int) ($orders[$key] ?? 0),
            ];
        }

        return $days;
    }

    private function payments(?CarbonInterface $from, ?CarbonInterface $to)
    {
        return Payment::query()->when($from && $to, fn ($q) => $q->whereBetween('paid_at', [$from, $to]));
    }
}
