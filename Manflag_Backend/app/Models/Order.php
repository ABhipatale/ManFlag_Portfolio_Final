<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Order extends Model
{
    public const STATUS_PENDING = 'pending_confirmation';
    public const STATUS_CONFIRMED = 'confirmed';
    public const STATUS_READY = 'ready_for_pickup';
    public const STATUS_COMPLETED = 'completed';
    public const STATUS_CANCELLED = 'cancelled';

    public const PAYMENT_UNPAID = 'unpaid';
    public const PAYMENT_PARTIAL = 'partially_paid';
    public const PAYMENT_PAID = 'paid';
    public const PAYMENT_REFUNDED = 'refunded';

    public const STOCK_NONE = 'none';
    public const STOCK_RESERVED = 'reserved';
    public const STOCK_DEDUCTED = 'deducted';
    public const STOCK_RELEASED = 'released';

    public const SOURCE_ONLINE = 'online';
    public const SOURCE_COUNTER = 'counter';
    public const SOURCE_STAFF = 'staff';

    /** Which status an order may move to. Completed can step back once, to undo a wrong tap. */
    public const TRANSITIONS = [
        self::STATUS_PENDING => [self::STATUS_CONFIRMED, self::STATUS_READY, self::STATUS_COMPLETED, self::STATUS_CANCELLED],
        self::STATUS_CONFIRMED => [self::STATUS_READY, self::STATUS_COMPLETED, self::STATUS_CANCELLED],
        self::STATUS_READY => [self::STATUS_CONFIRMED, self::STATUS_COMPLETED, self::STATUS_CANCELLED],
        self::STATUS_COMPLETED => [self::STATUS_READY, self::STATUS_CANCELLED],
        self::STATUS_CANCELLED => [],
    ];

    protected $fillable = [
        'order_number',
        'source',
        'client_ref',
        'customer_id',
        'customer_name',
        'customer_phone',
        'customer_email',
        'pickup_method',
        'customer_note',
        'cancellation_reason',
        'order_status',
        'payment_status',
        'payment_method',
        'subtotal',
        'discount_amount',
        'total_amount',
        'paid_amount',
        'stock_state',
        'created_from_inquiry_id',
        'confirmed_at',
        'ready_at',
        'completed_at',
        'cancelled_at',
    ];

    protected $casts = [
        'subtotal' => 'decimal:2',
        'discount_amount' => 'decimal:2',
        'total_amount' => 'decimal:2',
        'paid_amount' => 'decimal:2',
        'confirmed_at' => 'datetime',
        'ready_at' => 'datetime',
        'completed_at' => 'datetime',
        'cancelled_at' => 'datetime',
    ];

    protected $hidden = ['client_ref'];

    /** Orders with money still to collect. */
    public function scopeWithDue(Builder $query): Builder
    {
        return $query->where('order_status', '!=', self::STATUS_CANCELLED)
            ->whereIn('payment_status', [self::PAYMENT_UNPAID, self::PAYMENT_PARTIAL])
            ->whereColumn('paid_amount', '<', 'total_amount');
    }

    public function dueAmount(): float
    {
        return max(0, round((float) $this->total_amount - (float) $this->paid_amount, 2));
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function statusHistory(): HasMany
    {
        return $this->hasMany(OrderStatusHistory::class)->latest()->latest('id');
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class)->latest('paid_at');
    }

    public function inventoryTransactions(): HasMany
    {
        return $this->hasMany(InventoryTransaction::class)->latest();
    }
}
