<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->foreignId('category_id')->constrained('categories')->restrictOnDelete();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('sku', 100)->unique();
            $table->string('brand')->nullable()->index();
            $table->string('short_description', 500)->nullable();
            $table->longText('description')->nullable();
            $table->decimal('selling_price', 10, 2);
            $table->decimal('original_price', 10, 2)->nullable();
            $table->integer('stock_quantity')->default(0);
            $table->integer('reserved_quantity')->default(0);
            $table->integer('low_stock_threshold')->default(5);
            $table->boolean('has_variants')->default(false);
            $table->string('weight', 100)->nullable();
            $table->string('serving_size', 100)->nullable();
            $table->string('product_type', 100)->nullable();
            $table->string('manufacturer')->nullable();
            $table->date('expiry_date')->nullable();
            $table->json('specifications')->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->boolean('is_featured')->default(false)->index();
            $table->boolean('is_visible')->default(true)->index();
            $table->softDeletes();
            $table->timestamps();

            $table->index(['category_id', 'is_active', 'is_visible']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('products');
    }
};
