<?php

use App\Http\Controllers\Api\Admin\AuthController;
use App\Http\Controllers\Api\Admin\CategoryController;
use App\Http\Controllers\Api\Admin\CustomerController;
use App\Http\Controllers\Api\Admin\DashboardController;
use App\Http\Controllers\Api\Admin\InquiryController;
use App\Http\Controllers\Api\Admin\InventoryController;
use App\Http\Controllers\Api\Admin\OrderController;
use App\Http\Controllers\Api\Admin\ProductController;
use App\Http\Controllers\Api\Admin\ReportController;
use App\Http\Controllers\Api\Admin\SettingController;
use App\Http\Controllers\Api\BookingController;
use App\Http\Controllers\Api\ContactController;
use App\Http\Controllers\Api\Shop\ShopController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Existing Portfolio API Routes (PRESERVED)
|--------------------------------------------------------------------------
*/
Route::get('/health', fn () => response()->json(['status' => 'ok', 'service' => 'ManFlag API']));

Route::post('/contact', [ContactController::class, 'storeContact'])
    ->middleware('throttle:10,1');

Route::post('/book-call', [BookingController::class, 'storeBooking'])
    ->middleware('throttle:10,1');

/*
|--------------------------------------------------------------------------
| Public E-Commerce Storefront Routes (/api/shop/*)
|--------------------------------------------------------------------------
*/
Route::prefix('shop')->group(function () {
    Route::get('/settings', [ShopController::class, 'settings']);
    Route::get('/categories', [ShopController::class, 'categories']);
    Route::get('/categories/{slug}/products', [ShopController::class, 'categoryProducts']);
    Route::get('/featured-products', [ShopController::class, 'featuredProducts']);
    Route::get('/products', [ShopController::class, 'products']);
    Route::get('/products/{slug}', [ShopController::class, 'showProduct']);

    Route::post('/orders', [ShopController::class, 'placeOrder'])
        ->middleware('throttle:15,1');
    Route::get('/orders/{orderNumber}', [ShopController::class, 'lookupOrder'])
        ->middleware('throttle:20,1');

    Route::post('/inquiries', [ShopController::class, 'submitInquiry'])
        ->middleware('throttle:10,1');
});

/*
|--------------------------------------------------------------------------
| Admin Authentication Routes
|--------------------------------------------------------------------------
*/
Route::post('/admin/login', [AuthController::class, 'login'])
    ->middleware('throttle:5,1');

/*
|--------------------------------------------------------------------------
| Protected Admin Dashboard Routes (/api/admin/*)
|--------------------------------------------------------------------------
*/
Route::prefix('admin')->middleware(['auth:sanctum', 'admin'])->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::put('/profile', [AuthController::class, 'updateProfile']);
    Route::put('/password', [AuthController::class, 'updatePassword']);

    Route::get('/dashboard', [DashboardController::class, 'index']);

    Route::get('/categories', [CategoryController::class, 'index']);
    Route::post('/categories', [CategoryController::class, 'store']);
    Route::post('/categories/{category}', [CategoryController::class, 'update']);
    Route::put('/categories/{category}', [CategoryController::class, 'update']);
    Route::delete('/categories/{category}', [CategoryController::class, 'destroy']);

    Route::get('/products', [ProductController::class, 'index']);
    Route::post('/products', [ProductController::class, 'store']);
    Route::get('/products/{product}', [ProductController::class, 'show']);
    Route::post('/products/{product}', [ProductController::class, 'update']);
    Route::put('/products/{product}', [ProductController::class, 'update']);
    Route::delete('/products/{product}', [ProductController::class, 'destroy']);
    Route::delete('/products/{product}/images/{image}', [ProductController::class, 'deleteImage']);
    Route::put('/products/{product}/images/{image}/primary', [ProductController::class, 'setPrimaryImage']);

    Route::get('/inventory', [InventoryController::class, 'index']);
    Route::post('/inventory/adjustments', [InventoryController::class, 'adjust']);
    Route::get('/inventory/transactions', [InventoryController::class, 'transactions']);

    Route::get('/orders', [OrderController::class, 'index']);
    Route::post('/orders', [OrderController::class, 'store']);
    Route::get('/orders/{order}', [OrderController::class, 'show']);
    Route::put('/orders/{order}/status', [OrderController::class, 'updateStatus']);
    Route::put('/orders/{order}/payment', [OrderController::class, 'recordPayment']);

    Route::get('/customers', [CustomerController::class, 'index']);
    Route::get('/customers/{customer}', [CustomerController::class, 'show']);

    Route::get('/inquiries', [InquiryController::class, 'index']);
    Route::get('/inquiries/{inquiry}', [InquiryController::class, 'show']);
    Route::put('/inquiries/{inquiry}', [InquiryController::class, 'update']);
    Route::post('/inquiries/{inquiry}/convert', [InquiryController::class, 'convertToOrder']);

    Route::get('/reports', [ReportController::class, 'index']);
    Route::get('/reports/export/{type}', [ReportController::class, 'exportCsv'])
        ->whereIn('type', ['sales', 'orders', 'products']);

    Route::get('/settings', [SettingController::class, 'index']);
    Route::put('/settings', [SettingController::class, 'update']);
});
