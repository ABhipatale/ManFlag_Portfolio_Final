<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\Inquiry;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderStatusHistory;
use App\Models\Payment;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\StoreSetting;
use App\Support\Limits;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OrderService
{
    /** MySQL may cancel one of two orders that need the same stock at the same time; that one simply runs again. */
    private const DEADLOCK_TRIES = 3;

    public function __construct(
        private readonly InventoryService $inventoryService
    ) {}

    public function generateOrderNumber(): string
    {
        $datePrefix = now(config('app.timezone', 'Asia/Kolkata'))->format('Ymd');
        $prefix = "MF-{$datePrefix}-";

        $last = Order::where('order_number', 'like', "{$prefix}%")
            ->orderByDesc('order_number')
            ->value('order_number');

        $seq = 1;
        if ($last) {
            $seq = ((int) substr($last, strlen($prefix))) + 1;
        }

        return $prefix . str_pad((string) $seq, 4, '0', STR_PAD_LEFT);
    }

    public function generateInquiryNumber(): string
    {
        $datePrefix = now(config('app.timezone', 'Asia/Kolkata'))->format('Ymd');
        $prefix = "INQ-{$datePrefix}-";

        $last = Inquiry::where('inquiry_number', 'like', "{$prefix}%")
            ->orderByDesc('inquiry_number')
            ->value('inquiry_number');

        $seq = 1;
        if ($last) {
            $seq = ((int) substr($last, strlen($prefix))) + 1;
        }

        return $prefix . str_pad((string) $seq, 4, '0', STR_PAD_LEFT);
    }

    /**
     * Find or create a customer by mobile number. Only staff may rename an existing customer:
     * anyone can type someone else's number at checkout.
     */
    public function upsertCustomer(string $name, string $phone, ?string $email = null, bool $isStaff = false): Customer
    {
        $normalized = Customer::normalizePhone($phone);
        $customer = Customer::where('phone', $normalized)->first();

        if ($customer) {
            if ($isStaff && $name !== '') {
                $customer->name = $name;
            }
            if ($email && !$customer->email) {
                $customer->email = $email;
            }
            $customer->save();
            return $customer;
        }

        if (!preg_match('/^[6-9]\d{9}$/', $normalized)) {
            throw ValidationException::withMessages([
                'customer_phone' => ['Please enter a valid 10-digit mobile number.'],
            ]);
        }

        return Customer::create([
            'name' => $name !== '' ? $name : 'Customer',
            'phone' => $normalized,
            'email' => $email,
        ]);
    }

    /**
     * Create an order using only database prices, options and stock.
     *
     * Sending the same client_ref twice (double tap, network retry) returns the first order.
     */
    public function createOrder(
        array $data,
        ?int $createdFromInquiryId = null,
        ?int $actorUserId = null,
        string $source = Order::SOURCE_ONLINE
    ): Order {
        return $this->once($data['client_ref'] ?? null, fn () => DB::transaction(
            fn () => $this->buildOrder($data, $createdFromInquiryId, $actorUserId, $source),
            self::DEADLOCK_TRIES
        ));
    }

    /**
     * Sell over the counter in one step: create the order, take the money, hand over the goods.
     */
    public function sellAtCounter(array $data, int $userId): Order
    {
        return $this->once($data['client_ref'] ?? null, fn () => DB::transaction(function () use ($data, $userId) {
            $order = $this->buildOrder($data, null, $userId, Order::SOURCE_COUNTER);
            $total = (float) $order->total_amount;
            $received = $data['payment_method'] === 'later' ? 0.0 : (float) ($data['amount_received'] ?? $total);

            if ($received < $total && !$order->customer_id) {
                throw ValidationException::withMessages([
                    'customer_phone' => ["Add the customer's mobile number so you know who still owes money."],
                ]);
            }

            return $this->handOver($order, [
                'amount' => $received,
                'method' => $data['payment_method'],
                'reference' => $data['reference'] ?? null,
            ], $userId, 'Sold at counter');
        }, self::DEADLOCK_TRIES));
    }

    /** Take any payment due and complete the order together, so neither step is forgotten. */
    public function handOver(Order $order, array $payment, int $userId, ?string $note = null): Order
    {
        return DB::transaction(function () use ($order, $payment, $userId, $note) {
            if ((float) ($payment['amount'] ?? 0) > 0) {
                $this->recordPayment($order, $payment, $userId);
            }

            return $this->updateStatus($order, Order::STATUS_COMPLETED, $note, $userId);
        }, self::DEADLOCK_TRIES);
    }

    /**
     * Current price and availability for cart lines, with a plain message when a line has a problem.
     */
    public function quote(array $items): array
    {
        return array_map(function (array $entry) {
            $product = Product::storefront()->with('activeVariants')->find($entry['product_id']);
            $variantId = $entry['product_variant_id'] ?? null;
            $item = $product?->has_variants ? $product->activeVariants->firstWhere('id', $variantId) : $product;
            $available = $item ? (int) $item->available_stock : 0;

            return [
                'product_id' => (int) $entry['product_id'],
                'product_variant_id' => $variantId ? (int) $variantId : null,
                'unit_price' => $item ? (float) $item->selling_price : null,
                'available_stock' => $available,
                'problem' => match (true) {
                    !$item => 'No longer available',
                    $available <= 0 => 'Out of stock',
                    $available < (int) $entry['quantity'] => "Only {$available} left",
                    default => null,
                },
            ];
        }, array_values($items));
    }

    /**
     * Run a create step at most once per client_ref. Order numbers are sequential, so two orders in
     * the same instant can collide on the unique index; in that case try again with the next number.
     */
    private function once(?string $clientRef, callable $create): Order
    {
        return retry(4, function () use ($clientRef, $create) {
            $existing = $clientRef ? Order::where('client_ref', $clientRef)->first() : null;

            return $existing
                ? $existing->load(['items', 'statusHistory', 'payments'])
                : $create();
        }, 50, fn (\Throwable $e) => $e instanceof UniqueConstraintViolationException);
    }

    private function buildOrder(array $data, ?int $createdFromInquiryId, ?int $actorUserId, string $source): Order
    {
        $isStaff = $actorUserId !== null;
        $inquiry = $createdFromInquiryId ? Inquiry::lockForUpdate()->find($createdFromInquiryId) : null;
        if ($inquiry?->converted_order_id) {
            throw ValidationException::withMessages([
                'created_from_inquiry_id' => ['This inquiry already has an order.'],
            ]);
        }

        $typedName = trim($data['customer_name'] ?? '');
        $customer = empty($data['customer_phone'])
            ? null // counter sale without customer details
            : $this->upsertCustomer($typedName, $data['customer_phone'], $data['customer_email'] ?? null, $isStaff);

        $lineItems = [];
        $subtotal = 0.0;

        foreach ($data['items'] as $entry) {
            $qty = (int) $entry['quantity'];
            if ($qty <= 0) {
                throw ValidationException::withMessages([
                    'items' => ['Item quantity must be at least 1.'],
                ]);
            }

            $product = Product::lockForUpdate()->with('category')->find($entry['product_id']);
            // Staff can still sell items that are hidden from the website
            $canSell = $product && ($isStaff
                || ($product->is_active && $product->is_visible && $product->category?->is_active));
            if (!$canSell) {
                throw ValidationException::withMessages([
                    'items' => ['One or more selected products are no longer available.'],
                ]);
            }

            $variant = null;
            if ($product->has_variants) {
                if (empty($entry['product_variant_id'])) {
                    throw ValidationException::withMessages([
                        'items' => ["Please choose an option for {$product->name}."],
                    ]);
                }
                $variant = ProductVariant::lockForUpdate()
                    ->where('product_id', $product->id)
                    ->where('is_active', true)
                    ->find($entry['product_variant_id']);

                if (!$variant) {
                    throw ValidationException::withMessages([
                        'items' => ["The chosen option for {$product->name} is unavailable."],
                    ]);
                }

                $unitPrice = (float) $variant->selling_price;
                $available = (int) $variant->stock_quantity - (int) $variant->reserved_quantity;
                $sku = $variant->sku;
                $variantLabel = $variant->label;
            } else {
                $unitPrice = (float) $product->selling_price;
                $available = (int) $product->stock_quantity - (int) $product->reserved_quantity;
                $sku = $product->sku;
                $variantLabel = null;
            }

            if ($available < $qty) {
                $label = $variantLabel ? "{$product->name} ({$variantLabel})" : $product->name;
                throw ValidationException::withMessages([
                    'items' => [$available > 0 ? "Only {$available} of {$label} left in stock." : "{$label} is out of stock."],
                ]);
            }

            $lineTotal = round($unitPrice * $qty, 2);
            $subtotal += $lineTotal;

            $lineItems[] = [
                'product_id' => $product->id,
                'product_variant_id' => $variant?->id,
                'product_name' => $product->name,
                'product_sku' => $sku,
                'variant_label' => $variantLabel,
                'unit_price' => $unitPrice,
                'quantity' => $qty,
                'line_total' => $lineTotal,
            ];
        }

        $subtotal = round($subtotal, 2);
        if ($subtotal > Limits::ORDER_TOTAL) {
            throw ValidationException::withMessages([
                'items' => ['This order is too large. Please split it into smaller orders.'],
            ]);
        }
        $discount = $isStaff ? round((float) ($data['discount_amount'] ?? 0), 2) : 0.0;
        if ($discount > $subtotal) {
            throw ValidationException::withMessages([
                'discount_amount' => ['Discount cannot be more than the order total.'],
            ]);
        }
        $total = round($subtotal - $discount, 2);

        $order = Order::create([
            'order_number' => $this->generateOrderNumber(),
            'source' => $source,
            'client_ref' => $data['client_ref'] ?? null,
            'customer_id' => $customer?->id,
            'customer_name' => $typedName ?: ($customer?->name ?? 'Walk-in customer'),
            'customer_phone' => $customer?->phone ?? '',
            'customer_email' => $data['customer_email'] ?? null,
            'pickup_method' => $data['pickup_method'] ?? 'gym_pickup',
            'customer_note' => $data['customer_note'] ?? null,
            'order_status' => Order::STATUS_PENDING,
            'payment_status' => $total > 0 ? Order::PAYMENT_UNPAID : Order::PAYMENT_PAID,
            'payment_method' => $data['payment_method'] ?? 'pay_at_gym',
            'subtotal' => $subtotal,
            'discount_amount' => $discount,
            'total_amount' => $total,
            'paid_amount' => 0,
            'stock_state' => Order::STOCK_NONE,
            'created_from_inquiry_id' => $createdFromInquiryId,
        ]);

        foreach ($lineItems as $item) {
            $order->items()->create($item);
        }

        $order->load('items');

        // A counter sale is deducted straight away, so there is nothing to reserve
        if ($source !== Order::SOURCE_COUNTER && StoreSetting::getValue('reserve_stock_on_order', '1') === '1') {
            $this->inventoryService->reserveForOrder($order);
        }

        OrderStatusHistory::create([
            'order_id' => $order->id,
            'user_id' => $actorUserId,
            'from_status' => null,
            'to_status' => Order::STATUS_PENDING,
            'note' => match (true) {
                $createdFromInquiryId !== null => 'Order created from inquiry',
                $source === Order::SOURCE_COUNTER => 'Counter sale started',
                $isStaff => 'Order added by staff',
                default => 'Order placed by customer',
            },
        ]);

        if ($inquiry) {
            $inquiry->status = Inquiry::STATUS_CONVERTED;
            $inquiry->converted_order_id = $order->id;
            $inquiry->save();
        }

        return $order->load(['items', 'statusHistory', 'payments']);
    }

    /**
     * Transition order status safely with inventory rules and history logging.
     */
    public function updateStatus(
        Order $order,
        string $newStatus,
        ?string $note,
        ?int $userId,
        bool $restoreStockOnCancel = false
    ): Order {
        return DB::transaction(function () use ($order, $newStatus, $note, $userId, $restoreStockOnCancel) {
            $locked = Order::lockForUpdate()->with('items')->findOrFail($order->id);
            $oldStatus = $locked->order_status;

            if ($oldStatus === $newStatus) {
                return $locked->load(['items', 'statusHistory.user:id,name', 'payments.recordedBy:id,name']);
            }

            if (!in_array($newStatus, Order::TRANSITIONS[$oldStatus] ?? [], true)) {
                throw ValidationException::withMessages([
                    'order_status' => [$oldStatus === Order::STATUS_CANCELLED
                        ? 'Cancelled orders cannot be reopened. Please create a new order.'
                        : 'This order cannot go back to that step.'],
                ]);
            }

            if ($newStatus === Order::STATUS_CONFIRMED) {
                $this->inventoryService->deductForConfirmedOrder($locked, $userId);
                $locked->confirmed_at = $locked->confirmed_at ?? now();
            } elseif ($newStatus === Order::STATUS_READY) {
                if ($locked->stock_state !== Order::STOCK_DEDUCTED) {
                    $this->inventoryService->deductForConfirmedOrder($locked, $userId);
                }
                $locked->confirmed_at = $locked->confirmed_at ?? now();
                $locked->ready_at = $locked->ready_at ?? now();
                $locked->completed_at = null;
            } elseif ($newStatus === Order::STATUS_COMPLETED) {
                if ($locked->stock_state !== Order::STOCK_DEDUCTED) {
                    $this->inventoryService->deductForConfirmedOrder($locked, $userId);
                }
                $locked->confirmed_at = $locked->confirmed_at ?? now();
                $locked->completed_at = now();
            } elseif ($newStatus === Order::STATUS_CANCELLED) {
                $this->inventoryService->releaseOrRestoreForCancelledOrder($locked, $restoreStockOnCancel, $userId);
                $locked->cancellation_reason = $note;
                $locked->cancelled_at = now();
            }

            $locked->order_status = $newStatus;
            $locked->save();

            OrderStatusHistory::create([
                'order_id' => $locked->id,
                'user_id' => $userId,
                'from_status' => $oldStatus,
                'to_status' => $newStatus,
                'note' => $note,
            ]);

            return $locked->load(['items', 'statusHistory.user:id,name', 'payments.recordedBy:id,name']);
        }, self::DEADLOCK_TRIES);
    }

    /**
     * Record a payment or refund against an order and recalculate payment_status.
     */
    public function recordPayment(Order $order, array $data, int $userId): Order
    {
        return DB::transaction(function () use ($order, $data, $userId) {
            $locked = Order::lockForUpdate()->findOrFail($order->id);
            $type = $data['type'] ?? 'payment';
            $amount = round((float) $data['amount'], 2);

            if ($amount <= 0) {
                throw ValidationException::withMessages([
                    'amount' => ['Amount must be greater than zero.'],
                ]);
            }

            $limit = $type === 'refund' ? (float) $locked->paid_amount : $locked->dueAmount();
            $isCancelled = $locked->order_status === Order::STATUS_CANCELLED;
            if (($isCancelled && $type === 'payment') || $amount > $limit) {
                throw ValidationException::withMessages([
                    'amount' => [match (true) {
                        $isCancelled && $type === 'payment' => 'This order is cancelled, so it cannot take a payment.',
                        $type === 'refund' => 'You can refund at most ₹' . $this->money($limit) . '.',
                        $limit <= 0 => 'This order is already fully paid.',
                        default => 'Only ₹' . $this->money($limit) . ' is still due on this order.',
                    }],
                ]);
            }

            Payment::create([
                'order_id' => $locked->id,
                'recorded_by' => $userId,
                'amount' => $amount,
                'method' => $data['method'] ?? 'cash',
                'type' => $type,
                'reference' => $data['reference'] ?? null,
                'note' => $data['note'] ?? null,
                'paid_at' => $data['paid_at'] ?? now(),
            ]);

            $totalPaid = (float) $locked->payments()->where('type', 'payment')->sum('amount');
            $totalRefunded = (float) $locked->payments()->where('type', 'refund')->sum('amount');
            $netPaid = max(0, round($totalPaid - $totalRefunded, 2));
            $orderTotal = (float) $locked->total_amount;

            $locked->paid_amount = $netPaid;
            if ($type === 'payment') {
                $locked->payment_method = $data['method'] ?? $locked->payment_method;
            }

            if ($type === 'refund') {
                $locked->payment_status = Order::PAYMENT_REFUNDED;
            } elseif ($netPaid >= $orderTotal && $orderTotal > 0) {
                $locked->payment_status = Order::PAYMENT_PAID;
            } elseif ($netPaid > 0) {
                $locked->payment_status = Order::PAYMENT_PARTIAL;
            } else {
                $locked->payment_status = Order::PAYMENT_UNPAID;
            }

            $locked->save();

            OrderStatusHistory::create([
                'order_id' => $locked->id,
                'user_id' => $userId,
                'from_status' => $locked->order_status,
                'to_status' => $locked->order_status,
                'note' => ($type === 'refund' ? 'Refunded ₹' : 'Received ₹') . $this->money($amount)
                    . ' (' . strtoupper($data['method'] ?? 'cash') . ')',
            ]);

            return $locked->load(['items', 'statusHistory.user:id,name', 'payments.recordedBy:id,name']);
        }, self::DEADLOCK_TRIES);
    }

    private function money(float $amount): string
    {
        return rtrim(rtrim(number_format($amount, 2, '.', ''), '0'), '.');
    }
}
