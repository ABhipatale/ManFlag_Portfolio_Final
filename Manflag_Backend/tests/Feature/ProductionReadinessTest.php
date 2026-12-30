<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Inquiry;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Database\Seeders\AdminUserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** Problems that only show up on a real server: odd input, repeated requests, redeploys. */
class ProductionReadinessTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;
    private Category $category;

    protected function setUp(): void
    {
        parent::setUp();
        $this->admin = User::create(['name' => 'Owner', 'email' => 'owner@example.test', 'password' => 'first-password', 'role' => 'admin', 'is_active' => true]);
        $this->category = Category::create(['name' => 'Protein', 'slug' => 'protein', 'is_active' => true]);
    }

    private function product(array $with = []): Product
    {
        static $n = 0;
        $n++;

        return Product::create($with + [
            'category_id' => $this->category->id, 'name' => "Item {$n}", 'slug' => "item-{$n}", 'sku' => "ITEM-{$n}",
            'selling_price' => 100, 'stock_quantity' => 10, 'is_active' => true, 'is_visible' => true,
        ]);
    }

    private function order(Product $product, array $with = []): array
    {
        return $with + [
            'customer_name' => 'Asha', 'customer_phone' => '9876543210',
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
        ];
    }

    public function test_product_and_category_with_marathi_name_get_a_working_address(): void
    {
        Sanctum::actingAs($this->admin);
        $category = $this->postJson('/api/admin/categories', ['name' => 'प्रोटीन'])->assertCreated()->json('data');
        $this->assertNotSame('', $category['slug']);

        foreach (['व्हे', '!!!'] as $name) {
            $product = $this->postJson('/api/admin/products', ['name' => $name, 'category_id' => $category['id'], 'selling_price' => 10, 'stock_quantity' => 1])
                ->assertCreated()->json('data');
            $this->assertNotSame('', $product['slug']);
            $this->getJson("/api/shop/products/{$product['slug']}")->assertOk()->assertJsonPath('data.name', $name);
        }
    }

    public function test_numbers_too_large_for_the_database_are_refused_politely(): void
    {
        Sanctum::actingAs($this->admin);
        $base = ['name' => 'Big', 'category_id' => $this->category->id];
        $this->postJson('/api/admin/products', $base + ['selling_price' => 999999999999])->assertStatus(422);
        $this->postJson('/api/admin/products', $base + ['selling_price' => 10, 'stock_quantity' => 99999999999])->assertStatus(422);
        $this->postJson('/api/admin/products', $base + ['variants' => [['label' => 'A', 'selling_price' => 999999999999]]])->assertStatus(422);
        $this->postJson('/api/admin/inventory/adjustments', ['product_id' => $this->product()->id, 'type' => 'restock', 'quantity' => 99999999999])->assertStatus(422);
    }

    public function test_order_with_too_many_lines_is_refused(): void
    {
        $line = ['product_id' => $this->product()->id, 'quantity' => 1];
        $this->postJson('/api/shop/orders', ['items' => array_fill(0, 51, $line)] + $this->order($this->product()))->assertStatus(422);
    }

    public function test_same_product_twice_in_one_order_cannot_oversell(): void
    {
        $product = $this->product(['stock_quantity' => 3]);
        $lines = [['product_id' => $product->id, 'quantity' => 2], ['product_id' => $product->id, 'quantity' => 2]];
        $this->postJson('/api/shop/orders', ['items' => $lines] + $this->order($product))->assertStatus(422);
        $this->assertSame(0, Order::count());
        $this->assertSame(0, $product->fresh()->reserved_quantity);
    }

    public function test_inquiry_becomes_only_one_order(): void
    {
        Sanctum::actingAs($this->admin);
        $product = $this->product();
        $inquiry = Inquiry::create(['inquiry_number' => 'INQ-1', 'customer_name' => 'Asha', 'customer_phone' => '9876543210', 'product_name' => $product->name, 'message' => 'Hello there', 'status' => 'new']);
        $data = $this->order($product, ['created_from_inquiry_id' => $inquiry->id]);
        $this->postJson('/api/admin/orders', $data)->assertCreated();
        $this->postJson('/api/admin/orders', $data)->assertStatus(422);
        $this->assertSame(1, Order::count());
    }

    public function test_seeding_again_keeps_the_password_the_owner_chose(): void
    {
        config(['shop.admin' => ['email' => 'owner@example.test', 'password' => 'first-password', 'name' => 'Owner']]);
        $this->admin->update(['password' => 'changed-by-owner']);
        $this->seed(AdminUserSeeder::class);
        $this->assertTrue(Hash::check('changed-by-owner', $this->admin->fresh()->password));
    }

    public function test_errors_do_not_reveal_how_the_server_is_built(): void
    {
        $this->assertStringNotContainsString('App\\', $this->getJson('/api/shop/products/none')->assertNotFound()->json('message'));
        Sanctum::actingAs($this->admin);
        $this->assertStringNotContainsString('App\\', $this->getJson('/api/admin/orders/999')->assertNotFound()->json('message'));
    }

    public function test_private_address_opened_in_a_browser_asks_for_login(): void
    {
        $this->get('/api/admin/orders')->assertStatus(401);
    }

    public function test_odd_input_never_crashes_the_shop(): void
    {
        $this->product();
        foreach (['search[]=a', 'category[]=x', 'brand[]=x', 'sort[]=a', 'per_page=-5', 'page=abc', 'min_price=abc', 'search=%25_%27%22'] as $query) {
            $this->assertLessThan(500, $this->getJson("/api/shop/products?{$query}")->status(), $query);
        }
        Sanctum::actingAs($this->admin);
        foreach (['products?search[]=a', 'products?category_id[]=1', 'orders?search[]=a', 'orders?order_status[]=a', 'orders?payment_status[]=a', 'customers?search[]=a', 'inquiries?status[]=a', 'inquiries?search[]=a', 'inventory?search[]=a', 'inventory?filter[]=a', 'inventory/transactions?type[]=a', 'inventory/transactions?product_id[]=1', 'customers/lookup?phone[]=1', 'reports?range[]=a'] as $path) {
            $this->assertLessThan(500, $this->getJson("/api/admin/{$path}")->status(), $path);
        }
        $this->assertLessThan(500, $this->putJson('/api/admin/settings', ['settings' => ['store_visible' => ['x'], 'currency_symbol' => ['y']]])->status());
    }

    public function test_password_guessing_is_limited_even_from_many_addresses(): void
    {
        for ($i = 0; $i < 20; $i++) {
            $last = $this->withServerVariables(['REMOTE_ADDR' => "10.0.0.{$i}"])->postJson('/api/admin/login', ['email' => 'owner@example.test', 'password' => 'wrong'])->status();
        }
        $this->assertSame(429, $last);
    }

    public function test_disabled_admin_loses_access_at_once(): void
    {
        $token = $this->admin->createToken('t')->plainTextToken;
        $this->withToken($token)->getJson('/api/admin/me')->assertOk();
        $this->admin->update(['is_active' => false]);
        $this->app['auth']->forgetGuards();
        $this->withToken($token)->getJson('/api/admin/me')->assertStatus(403);
    }

    public function test_first_admin_is_created_from_saved_configuration(): void
    {
        config(['shop.admin' => ['email' => 'new@example.test', 'password' => 'first-password', 'name' => 'New owner']]);
        $this->seed(AdminUserSeeder::class);
        $this->postJson('/api/admin/login', ['email' => 'new@example.test', 'password' => 'first-password'])->assertOk();
    }

    public function test_owner_can_set_a_new_password_from_the_server(): void
    {
        $this->admin->createToken('old phone');
        $this->artisan('shop:admin owner@example.test')
            ->expectsQuestion('New password (at least 8 characters)', 'brand-new-pass')
            ->expectsQuestion('Type it again', 'brand-new-pass')
            ->assertSuccessful();
        $this->assertTrue(Hash::check('brand-new-pass', $this->admin->fresh()->password));
        $this->assertSame(0, $this->admin->tokens()->count());

        $this->artisan('shop:admin owner@example.test')
            ->expectsQuestion('New password (at least 8 characters)', 'other-pass-1')
            ->expectsQuestion('Type it again', 'other-pass-2')
            ->assertFailed();
        $this->assertTrue(Hash::check('brand-new-pass', $this->admin->fresh()->password));
    }

    public function test_correct_password_still_works_after_a_few_mistakes(): void
    {
        $this->postJson('/api/admin/login', ['email' => 'owner@example.test', 'password' => 'oops'])->assertStatus(422);
        $this->postJson('/api/admin/login', ['email' => 'owner@example.test', 'password' => 'first-password'])->assertOk();
    }

    public function test_damaged_product_options_are_refused(): void
    {
        Sanctum::actingAs($this->admin);
        $base = ['name' => 'Whey', 'category_id' => $this->category->id, 'has_variants' => true];
        foreach (['["text"]', '[{"label":["a"],"selling_price":5}]', '[{"label":"A","selling_price":5,"flavour":{"x":1}}]', '[]', 'not json'] as $options) {
            $this->postJson('/api/admin/products', $base + ['variants' => $options])->assertStatus(422);
        }
        $this->assertSame(0, Product::count());
    }

    public function test_order_total_that_cannot_be_stored_is_refused(): void
    {
        Sanctum::actingAs($this->admin);
        $product = $this->product(['selling_price' => 999999, 'stock_quantity' => 1000]);
        $this->postJson('/api/admin/sales', ['items' => [['product_id' => $product->id, 'quantity' => 500]], 'payment_method' => 'cash'])->assertStatus(422);
        $this->assertSame(1000, $product->fresh()->stock_quantity);
    }

    public function test_visitors_behind_the_hosting_network_are_told_apart(): void
    {
        config(['trustedproxy.proxies' => '*']);
        $limit = fn (string $visitor) => $this->withHeaders(['X-Forwarded-For' => $visitor])->postJson('/api/shop/inquiries', [])->headers->get('X-RateLimit-Remaining');
        $this->assertSame($limit('203.0.113.1'), $limit('203.0.113.2'));
    }
}
