<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Order;
use App\Models\Product;
use App\Models\StoreSetting;
use App\Models\User;
use Database\Seeders\StoreSettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class DailyOperationsTest extends TestCase
{
    use RefreshDatabase;

    private Product $creatine;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(StoreSettingsSeeder::class);
        Sanctum::actingAs(User::create([
            'name' => 'Owner', 'email' => 'owner@example.com', 'password' => 'secret-pass', 'role' => 'admin', 'is_active' => true,
        ]));

        $category = Category::create(['name' => 'Creatine', 'slug' => 'creatine', 'is_active' => true]);
        $this->creatine = Product::create([
            'category_id' => $category->id, 'name' => 'Creatine', 'slug' => 'creatine', 'sku' => 'CR-1', 'brand' => 'CoreLab',
            'selling_price' => 900, 'stock_quantity' => 10, 'low_stock_threshold' => 2,
        ]);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    private function sale(array $overrides = [])
    {
        return $this->postJson('/api/admin/sales', $overrides + [
            'items' => [['product_id' => $this->creatine->id, 'quantity' => 2]],
            'payment_method' => 'cash',
        ]);
    }

    private function onlineOrder(int $quantity = 1, array $overrides = [])
    {
        return $this->postJson('/api/shop/orders', $overrides + [
            'customer_name' => 'Rahul', 'customer_phone' => '9876543210',
            'items' => [['product_id' => $this->creatine->id, 'quantity' => $quantity]],
        ]);
    }

    public function test_counter_sale_takes_payment_and_stock_in_one_step(): void
    {
        $this->sale(['discount_amount' => 100])
            ->assertCreated()
            ->assertJsonPath('data.order_status', 'completed')
            ->assertJsonPath('data.payment_status', 'paid')
            ->assertJsonPath('data.total_amount', '1700.00')
            ->assertJsonPath('data.source', 'counter')
            ->assertJsonPath('data.customer_name', 'Walk-in customer');

        $this->assertSame(8, $this->creatine->refresh()->stock_quantity);
        $this->assertSame(0, $this->creatine->reserved_quantity);
    }

    public function test_repeating_a_request_never_creates_a_second_order(): void
    {
        $first = $this->sale(['client_ref' => 'tap-1'])->assertCreated()->json('data.id');
        $this->assertSame($first, $this->sale(['client_ref' => 'tap-1'])->json('data.id'));

        $online = $this->onlineOrder(1, ['client_ref' => 'tap-2'])->json('data.id');
        $this->assertSame($online, $this->onlineOrder(1, ['client_ref' => 'tap-2'])->json('data.id'));

        $this->assertSame(2, Order::count());
        $this->assertSame(8, $this->creatine->refresh()->stock_quantity);
        $this->assertSame(1, $this->creatine->reserved_quantity);
    }

    public function test_pay_later_needs_a_mobile_number_and_shows_as_customer_due(): void
    {
        $this->sale(['payment_method' => 'later'])->assertStatus(422)->assertJsonValidationErrorFor('customer_phone');
        $this->assertSame(0, Order::count(), 'A rejected sale leaves nothing behind');
        $this->assertSame(10, $this->creatine->refresh()->stock_quantity);

        $this->sale(['payment_method' => 'later', 'customer_name' => 'Sagar', 'customer_phone' => '9876543210'])->assertCreated();

        $response = $this->getJson('/api/admin/customers?has_due=1')->assertOk()->assertJsonPath('stats.with_due', 1);
        $this->assertEquals(1800, $response->json('data.data.0.total_due'));
        $this->assertEquals(1800, $response->json('stats.total_due'));
    }

    public function test_hand_over_collects_the_due_amount_and_completes(): void
    {
        $id = $this->onlineOrder(2)->json('data.id');

        $this->putJson("/api/admin/orders/{$id}/hand-over", ['amount' => 1800, 'method' => 'upi'])
            ->assertOk()
            ->assertJsonPath('data.order_status', 'completed')
            ->assertJsonPath('data.payment_status', 'paid');

        $this->assertSame(8, $this->creatine->refresh()->stock_quantity);
        $this->assertSame(0, $this->creatine->reserved_quantity);
    }

    public function test_payments_cannot_exceed_what_is_due_and_refunds_what_was_paid(): void
    {
        $id = $this->onlineOrder()->json('data.id');
        $pay = fn (array $data) => $this->putJson("/api/admin/orders/{$id}/payment", $data + ['method' => 'cash']);

        $pay(['amount' => 901])->assertStatus(422);
        $pay(['amount' => 900])->assertOk()->assertJsonPath('data.payment_status', 'paid');
        $pay(['amount' => 900])->assertStatus(422);
        $pay(['amount' => 1000, 'type' => 'refund'])->assertStatus(422);

        $this->putJson("/api/admin/orders/{$id}/status", ['order_status' => 'cancelled'])->assertOk();
        $pay(['amount' => 900, 'type' => 'refund'])->assertOk()->assertJsonPath('data.payment_status', 'refunded');

        $notes = collect($this->getJson("/api/admin/orders/{$id}")->json('data.status_history'))->pluck('note');
        $this->assertTrue($notes->contains('Received ₹900 (CASH)'));
        $this->assertTrue($notes->contains('Refunded ₹900 (CASH)'));
    }

    public function test_orders_cannot_jump_back_to_pending(): void
    {
        $id = $this->onlineOrder()->json('data.id');
        $to = fn (string $status) => $this->putJson("/api/admin/orders/{$id}/status", ['order_status' => $status]);

        $to('completed')->assertOk();
        $to('pending_confirmation')->assertStatus(422);
        $to('ready_for_pickup')->assertOk(); // undo a wrong tap
        $this->assertSame(9, $this->creatine->refresh()->stock_quantity, 'Undo does not touch stock twice');
        $to('completed')->assertOk();
        $this->assertSame(9, $this->creatine->refresh()->stock_quantity);
    }

    public function test_today_means_the_indian_calendar_day(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-12-28 20:00', 'Asia/Kolkata'));
        $this->sale(); // yesterday evening, after 18:30
        Carbon::setTestNow(Carbon::parse('2026-12-29 10:00', 'Asia/Kolkata'));
        $this->sale(['items' => [['product_id' => $this->creatine->id, 'quantity' => 1]], 'payment_method' => 'upi']);

        $dashboard = $this->getJson('/api/admin/dashboard')->assertOk();
        $this->assertEquals(900, $dashboard->json('data.summary.today_sales'));
        $this->assertEquals(['upi' => 900], $dashboard->json('data.today_by_method'));
        $this->assertSame(1, $dashboard->json('data.summary.today_orders'));
        $this->assertEquals([1800, 900], array_column(array_slice($dashboard->json('data.daily_sales'), -2), 'sales'));

        $this->assertEquals(1800, $this->getJson('/api/admin/reports?range=yesterday')->json('data.sales.paid_revenue'));
    }

    public function test_editing_a_product_does_not_overwrite_stock_sold_meanwhile(): void
    {
        $this->sale(); // 10 -> 8 while the edit form is open
        $this->putJson("/api/admin/products/{$this->creatine->id}", ['name' => 'Creatine 250g', 'original_price' => null])->assertOk();
        $this->assertSame(8, $this->creatine->refresh()->stock_quantity);

        $this->putJson("/api/admin/products/{$this->creatine->id}", ['stock_quantity' => 20])->assertOk();
        $this->assertDatabaseHas('inventory_transactions', ['type' => 'correction', 'previous_quantity' => 8, 'new_quantity' => 20]);
    }

    public function test_product_with_options_gets_codes_and_lowest_price_automatically(): void
    {
        $data = $this->postJson('/api/admin/products', [
            'category_id' => $this->creatine->category_id, 'name' => 'Whey', 'has_variants' => true,
            'variants' => [
                ['label' => 'Choc 2 KG', 'selling_price' => 4500, 'stock_quantity' => 3],
                ['label' => 'Choc 1 KG', 'selling_price' => 2500, 'stock_quantity' => 0],
            ],
        ])->assertCreated()->json('data');

        $this->assertSame('MF-WHEY', $data['sku']);
        $this->assertSame('2500.00', $data['selling_price']);
        $this->assertSame(['MF-WHEY-CHOC-2-KG', 'MF-WHEY-CHOC-1-KG'], array_column($data['variants'], 'sku'));
        $this->assertSame(3, $data['available_stock']);

        // The empty option raises an alert even though the product as a whole is in stock
        $this->getJson('/api/admin/products?stock=out_of_stock')->assertJsonPath('data.total', 1);
        $this->getJson('/api/admin/dashboard')->assertJsonPath('data.summary.out_of_stock_products', 1);

        $this->postJson('/api/admin/products', [
            'category_id' => $this->creatine->category_id, 'name' => 'Empty', 'has_variants' => true, 'variants' => [],
        ])->assertStatus(422);
    }

    public function test_archived_product_can_be_restored(): void
    {
        $this->deleteJson("/api/admin/products/{$this->creatine->id}")->assertOk();
        $this->getJson('/api/admin/products?status=archived')->assertJsonPath('data.total', 1);
        $this->postJson("/api/admin/products/{$this->creatine->id}/restore")->assertOk()->assertJsonPath('data.is_active', false);
        $this->assertNotNull(Product::find($this->creatine->id));
    }

    public function test_cart_check_reports_price_and_stock_problems(): void
    {
        $lines = $this->postJson('/api/shop/cart/check', ['items' => [
            ['product_id' => $this->creatine->id, 'quantity' => 11],
            ['product_id' => 9999, 'quantity' => 1],
        ]])->assertOk()->json('data');

        $this->assertSame('Only 10 left', $lines[0]['problem']);
        $this->assertEquals(900, $lines[0]['unit_price']);
        $this->assertSame('No longer available', $lines[1]['problem']);
    }

    public function test_closed_store_lists_and_sells_nothing_online(): void
    {
        StoreSetting::setValue('store_visible', '0');

        $this->getJson('/api/shop/products')->assertJsonPath('data.total', 0);
        $this->getJson('/api/shop/products/creatine')->assertNotFound();
        $this->onlineOrder()->assertStatus(422);
        $this->sale()->assertCreated(); // the counter keeps working
    }

    public function test_public_responses_hide_private_numbers_and_contact_details(): void
    {
        $product = $this->getJson('/api/shop/products')->assertJsonPath('data.data.0.available_stock', 10)->json('data.data.0');
        $this->assertArrayNotHasKey('stock_quantity', $product);
        $this->assertArrayNotHasKey('reserved_quantity', $product);

        $number = $this->onlineOrder()->json('data.order_number');
        $this->getJson("/api/shop/orders/{$number}?phone=9999999999")->assertNotFound();
        $order = $this->getJson("/api/shop/orders/{$number}?phone=9876543210")->assertOk()->json('data');
        $this->assertArrayNotHasKey('customer_phone', $order);
    }

    public function test_guest_checkout_cannot_rename_an_existing_customer(): void
    {
        $this->onlineOrder();
        $this->onlineOrder(1, ['customer_name' => 'Someone Else']);
        $this->assertDatabaseHas('customers', ['phone' => '9876543210', 'name' => 'Rahul']);
        $this->onlineOrder(1, ['customer_phone' => '12345678'])->assertStatus(422)->assertJsonValidationErrorFor('customer_phone');
    }

    public function test_csv_export_neutralises_spreadsheet_formulas(): void
    {
        $this->onlineOrder(1, ['customer_name' => '=HYPERLINK("http://bad")']);
        $csv = $this->get('/api/admin/reports/export/orders?range=today')->assertOk()->streamedContent();
        $this->assertStringContainsString("'=HYPERLINK", $csv);
    }

    public function test_every_admin_list_loads(): void
    {
        $this->sale();
        foreach (['badges', 'inventory', 'inventory/transactions', 'orders?order_status=open', 'orders?has_due=1', 'inquiries', 'reports?range=last_month',
            'reports?range=custom&from=2026-01-01&to=2026-01-05', 'customers/lookup?phone=9876543210', 'reports/export/products', 'reports/export/sales'] as $path) {
            $this->get("/api/admin/{$path}", ['Accept' => 'application/json'])->assertOk();
        }
        $this->getJson('/api/admin/reports?range=custom')->assertStatus(422);
    }

    public function test_shop_requests_do_not_use_up_the_login_limit(): void
    {
        $this->app['auth']->forgetGuards();
        for ($i = 0; $i < 6; $i++) {
            $this->postJson('/api/shop/cart/check', ['items' => [['product_id' => $this->creatine->id, 'quantity' => 1]]])->assertOk();
        }
        $login = ['email' => 'owner@example.com', 'password' => 'wrong-pass'];
        for ($i = 0; $i < 5; $i++) {
            $this->assertNotSame(429, $this->postJson('/api/admin/login', $login)->status());
        }
        $this->postJson('/api/admin/login', $login)->assertStatus(429);
    }
}
