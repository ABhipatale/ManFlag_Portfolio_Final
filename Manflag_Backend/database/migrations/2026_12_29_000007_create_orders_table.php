<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->string('order_number', 40)->unique();
            $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
            $table->string('customer_name');
            $table->string('customer_phone', 25)->index();
            $table->string('customer_email')->nullable();
            $table->string('pickup_method', 50)->default('gym_pickup');
            $table->text('customer_note')->nullable();
            $table->text('cancellation_reason')->nullable();
            $table->string('order_status', 40)->default('pending_confirmation')->index();
            $table->string('payment_status', 30)->default('unpaid')->index();
            $table->string('payment_method', 40)->default('pay_at_gym');
            $table->decimal('subtotal', 10, 2);
            $table->decimal('discount_amount', 10, 2)->default(0);
            $table->decimal('total_amount', 10, 2);
            $table->decimal('paid_amount', 10, 2)->default(0);
            $table->string('stock_state', 20)->default('none');
            $table->unsignedBigInteger('created_from_inquiry_id')->nullable()->index();
            $table->timestamp('confirmed_at')->nullable();
            $table->timestamp('ready_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->timestamps();

            $table->index(['order_status', 'created_at']);
            $table->index(['payment_status', 'completed_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('orders');
    }
};
