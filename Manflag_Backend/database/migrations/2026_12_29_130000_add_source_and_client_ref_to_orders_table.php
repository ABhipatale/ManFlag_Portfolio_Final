<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            // Where the order came from: online | counter | staff
            $table->string('source', 20)->default('online')->index();
            // Random id from the browser, so a double tap or a retry never creates a second order
            $table->string('client_ref', 64)->nullable()->unique();
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropUnique(['client_ref']);
            $table->dropIndex(['source']);
        });
        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn(['source', 'client_ref']);
        });
    }
};
