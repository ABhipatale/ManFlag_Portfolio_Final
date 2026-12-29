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
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OrderService
{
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
     * Find or create a customer record normalized by mobile number.
     */
    public function upsertCustomer(string $name, string $phone, ?string $email = null): Customer
    {
        $normalized = Customer::normalizePhone($phone);
        if (strlen($normalized) < 8) {
            throw ValidationException::withMessages([
                'customer_phone' => ['Please enter a valid mobile number.'],
            ]);
        }

        $customer = Customer::where('phone', $normalized)->first();
        if ($customer) {
            $customer->name = $name;
            if ($email && !$customer->email) {
                $customer->email = $email;
            }
            $customer->save();
            return $customer;
        }

        return Customer::create([
            'name' => $name,
            'phone' => $normalized,
            'email' => $email,
        ]);
    }

    /**
     * Create an order strictly trusting only database prices, variants, and stock.
     */
    public function createOrder(array $data, ?int $createdFromInquiryId = null, ?int $actorUserId = null): Order
    {
        return DB::transaction(function () use ($data, $createdFromInquiryId, $actorUserId) {
            $customer = $this->upsertCustomer(
                $data['customer_name'],
                $data['customer_phone'],
                $data['customer_email'] ?? null
            );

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
                if (!$product || !$product->is_active || !$product->is_visible || !$product->category?->is_active) {
                    throw ValidationException::withMessages([
                        'items' => ['One or more selected products are no longer available.'],
                    ]);
                }

                $variant = null;
                if ($product->has_variants) {
                    if (empty($entry['product_variant_id'])) {
                        throw ValidationException::withMessages([
                            'items' => ["Please select a variant for {$product->name}."],
                        ]);
                    }
                    $variant = ProductVariant::lockForUpdate()
                        ->where('product_id', $product->id)
                        ->where('is_active', true)
                        ->find($entry['product_variant_id']);

                    if (!$variant) {
                        throw ValidationException::withMessages([
                            'items' => ["Selected variant for {$product->name} is unavailable."],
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
                        'items' => ["Insufficient stock for {$label}. Only {$available} available."],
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
            $discount = 0.0;
            $total = max(0, round($subtotal - $discount, 2));

            $order = Order::create([
                'order_number' => $this->generateOrderNumber(),
                'customer_id' => $customer->id,
                'customer_name' => $data['customer_name'],
                'customer_phone' => $customer->phone,
                'customer_email' => $data['customer_email'] ?? null,
                'pickup_method' => $data['pickup_method'] ?? 'gym_pickup',
                'customer_note' => $data['customer_note'] ?? null,
                'order_status' => Order::STATUS_PENDING,
                'payment_status' => Order::PAYMENT_UNPAID,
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

            if (StoreSetting::getValue('reserve_stock_on_order', '1') === '1') {
                $this->inventoryService->reserveForOrder($order);
            }

            OrderStatusHistory::create([
                'order_id' => $order->id,
                'user_id' => $actorUserId,
                'from_status' => null,
                'to_status' => Order::STATUS_PENDING,
                'note' => $createdFromInquiryId ? 'Order created from inquiry' : 'Order placed by customer',
            ]);

            if ($createdFromInquiryId) {
                $inquiry = Inquiry::find($createdFromInquiryId);
                if ($inquiry) {
                    $inquiry->status = Inquiry::STATUS_CONVERTED;
                    $inquiry->converted_order_id = $order->id;
                    $inquiry->save();
                }
            }

            return $order->load(['items', 'statusHistory', 'payments']);
        });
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
                return $locked->load(['items', 'statusHistory.user:id,name', 'payments']);
            }

            if ($oldStatus === Order::STATUS_CANCELLED) {
                throw ValidationException::withMessages([
                    'order_status' => ['Cancelled orders cannot be reopened.'],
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
                $locked->ready_at = now();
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

            return $locked->load(['items', 'statusHistory.user:id,name', 'payments']);
        });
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
            $locked->payment_method = $data['method'] ?? $locked->payment_method;

            if ($totalRefunded > 0 && $netPaid <= 0) {
                $locked->payment_status = Order::PAYMENT_REFUNDED;
            } elseif ($netPaid >= $orderTotal && $orderTotal > 0) {
                $locked->payment_status = Order::PAYMENT_PAID;
            } elseif ($netPaid > 0) {
                $locked->payment_status = Order::PAYMENT_PARTIAL;
            } else {
                $locked->payment_status = Order::PAYMENT_UNPAID;
            }

            $locked->save();

            return $locked->load(['items', 'statusHistory.user:id,name', 'payments.recordedBy:id,name']);
        });
    }
}
