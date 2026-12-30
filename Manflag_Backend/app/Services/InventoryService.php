<?php

namespace App\Services;

use App\Models\InventoryTransaction;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Support\Limits;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class InventoryService
{
    /**
     * Adjust stock manually for a product or variant with full audit logging.
     */
    public function adjustStock(
        Product $product,
        ?ProductVariant $variant,
        string $type,
        int $quantity,
        ?string $reason,
        ?int $userId
    ): InventoryTransaction {
        return DB::transaction(function () use ($product, $variant, $type, $quantity, $reason, $userId) {
            if ($variant) {
                $target = ProductVariant::lockForUpdate()->findOrFail($variant->id);
                $productId = $product->id;
                $variantId = $target->id;
            } else {
                $target = Product::lockForUpdate()->findOrFail($product->id);
                $productId = $target->id;
                $variantId = null;
            }

            $previous = (int) $target->stock_quantity;

            if ($type === 'correction') {
                if ($quantity < 0) {
                    throw ValidationException::withMessages([
                        'quantity' => ['Corrected stock quantity cannot be negative.'],
                    ]);
                }
                $new = $quantity;
                $change = $new - $previous;
            } elseif (in_array($type, ['restock', 'manual_add', 'return_restore'], true)) {
                if ($quantity <= 0) {
                    throw ValidationException::withMessages([
                        'quantity' => ['Adjustment quantity must be greater than zero.'],
                    ]);
                }
                $change = $quantity;
                $new = $previous + $change;
            } elseif (in_array($type, ['manual_reduce', 'damaged', 'expired'], true)) {
                if ($quantity <= 0) {
                    throw ValidationException::withMessages([
                        'quantity' => ['Reduction quantity must be greater than zero.'],
                    ]);
                }
                $change = -$quantity;
                $new = $previous + $change;
            } else {
                throw ValidationException::withMessages([
                    'type' => ['Invalid inventory adjustment type.'],
                ]);
            }

            if ($new > Limits::STOCK) {
                throw ValidationException::withMessages([
                    'quantity' => ['Stock cannot be more than ' . Limits::STOCK . '.'],
                ]);
            }

            if ($new < 0) {
                throw ValidationException::withMessages([
                    'quantity' => ["Insufficient stock. Current stock is {$previous}."],
                ]);
            }

            if ($new < (int) $target->reserved_quantity) {
                throw ValidationException::withMessages([
                    'quantity' => ["Stock cannot be reduced below reserved quantity ({$target->reserved_quantity})."],
                ]);
            }

            $target->stock_quantity = $new;
            $target->save();

            return InventoryTransaction::create([
                'product_id' => $productId,
                'product_variant_id' => $variantId,
                'order_id' => null,
                'user_id' => $userId,
                'type' => $type,
                'previous_quantity' => $previous,
                'change_quantity' => $change,
                'new_quantity' => $new,
                'reason' => $reason,
            ]);
        });
    }

    /**
     * Reserve stock when a pending order is created.
     */
    public function reserveForOrder(Order $order): void
    {
        foreach ($order->items as $item) {
            $target = $item->product_variant_id
                ? ProductVariant::lockForUpdate()->findOrFail($item->product_variant_id)
                : Product::lockForUpdate()->findOrFail($item->product_id);

            $available = (int) $target->stock_quantity - (int) $target->reserved_quantity;
            if ($available < $item->quantity) {
                $label = $item->variant_label ? "{$item->product_name} ({$item->variant_label})" : $item->product_name;
                throw ValidationException::withMessages([
                    'items' => ["Insufficient stock for {$label}. Only {$available} available."],
                ]);
            }

            $target->reserved_quantity = (int) $target->reserved_quantity + $item->quantity;
            $target->save();

            InventoryTransaction::create([
                'product_id' => $item->product_id,
                'product_variant_id' => $item->product_variant_id,
                'order_id' => $order->id,
                'user_id' => null,
                'type' => 'reservation',
                'previous_quantity' => (int) $target->stock_quantity,
                'change_quantity' => 0,
                'new_quantity' => (int) $target->stock_quantity,
                'reason' => "Reserved {$item->quantity} for order {$order->order_number}",
            ]);
        }

        $order->stock_state = Order::STOCK_RESERVED;
        $order->save();
    }

    /**
     * Deduct physical stock exactly once when an order is confirmed.
     */
    public function deductForConfirmedOrder(Order $order, ?int $userId): void
    {
        if ($order->stock_state === Order::STOCK_DEDUCTED) {
            return;
        }

        $wasReserved = $order->stock_state === Order::STOCK_RESERVED;

        foreach ($order->items as $item) {
            $target = $item->product_variant_id
                ? ProductVariant::withTrashed()->lockForUpdate()->find($item->product_variant_id)
                : Product::withTrashed()->lockForUpdate()->find($item->product_id);

            if (!$target) {
                continue;
            }

            if (!$wasReserved) {
                $available = (int) $target->stock_quantity - (int) $target->reserved_quantity;
                if ($available < $item->quantity) {
                    $label = $item->variant_label ? "{$item->product_name} ({$item->variant_label})" : $item->product_name;
                    throw ValidationException::withMessages([
                        'order_status' => ["Insufficient stock to confirm {$label}. Only {$available} available."],
                    ]);
                }
            }

            $previous = (int) $target->stock_quantity;
            $new = max(0, $previous - $item->quantity);

            if ($wasReserved) {
                $target->reserved_quantity = max(0, (int) $target->reserved_quantity - $item->quantity);
            }
            $target->stock_quantity = $new;
            $target->save();

            InventoryTransaction::create([
                'product_id' => $item->product_id,
                'product_variant_id' => $item->product_variant_id,
                'order_id' => $order->id,
                'user_id' => $userId,
                'type' => 'sale_deduction',
                'previous_quantity' => $previous,
                'change_quantity' => -$item->quantity,
                'new_quantity' => $new,
                'reason' => $order->source === Order::SOURCE_COUNTER
                    ? "Sold at counter ({$order->order_number})"
                    : "Order {$order->order_number} confirmed",
            ]);
        }

        $order->stock_state = Order::STOCK_DEDUCTED;
        $order->save();
    }

    /**
     * Release reserved stock or optionally restore deducted stock when cancelling.
     */
    public function releaseOrRestoreForCancelledOrder(Order $order, bool $restoreDeducted, ?int $userId): void
    {
        if ($order->stock_state === Order::STOCK_RELEASED || $order->stock_state === Order::STOCK_NONE) {
            return;
        }

        if ($order->stock_state === Order::STOCK_RESERVED) {
            foreach ($order->items as $item) {
                $target = $item->product_variant_id
                    ? ProductVariant::withTrashed()->lockForUpdate()->find($item->product_variant_id)
                    : Product::withTrashed()->lockForUpdate()->find($item->product_id);

                if (!$target) {
                    continue;
                }

                $target->reserved_quantity = max(0, (int) $target->reserved_quantity - $item->quantity);
                $target->save();

                InventoryTransaction::create([
                    'product_id' => $item->product_id,
                    'product_variant_id' => $item->product_variant_id,
                    'order_id' => $order->id,
                    'user_id' => $userId,
                    'type' => 'reservation_release',
                    'previous_quantity' => (int) $target->stock_quantity,
                    'change_quantity' => 0,
                    'new_quantity' => (int) $target->stock_quantity,
                    'reason' => "Released reservation for cancelled order {$order->order_number}",
                ]);
            }

            $order->stock_state = Order::STOCK_RELEASED;
            $order->save();
            return;
        }

        if ($order->stock_state === Order::STOCK_DEDUCTED && $restoreDeducted) {
            foreach ($order->items as $item) {
                $target = $item->product_variant_id
                    ? ProductVariant::withTrashed()->lockForUpdate()->find($item->product_variant_id)
                    : Product::withTrashed()->lockForUpdate()->find($item->product_id);

                if (!$target) {
                    continue;
                }

                $previous = (int) $target->stock_quantity;
                $new = $previous + $item->quantity;
                $target->stock_quantity = $new;
                $target->save();

                InventoryTransaction::create([
                    'product_id' => $item->product_id,
                    'product_variant_id' => $item->product_variant_id,
                    'order_id' => $order->id,
                    'user_id' => $userId,
                    'type' => 'return_restore',
                    'previous_quantity' => $previous,
                    'change_quantity' => $item->quantity,
                    'new_quantity' => $new,
                    'reason' => "Stock restored for cancelled/returned order {$order->order_number}",
                ]);
            }

            $order->stock_state = Order::STOCK_RELEASED;
            $order->save();
        }
    }
}
