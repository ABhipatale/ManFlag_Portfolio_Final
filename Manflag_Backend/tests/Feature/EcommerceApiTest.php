<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use Database\Seeders\StoreSettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class EcommerceApiTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;
    private string $adminToken;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(StoreSettingsSeeder::class);

        $this->admin = User::create([
            'name' => 'Gym Owner',
            'email' => 'owner@manflagfitness.com',
            'password' => Hash::make('StrongPass123!'),
            'role' => 'admin',
            'is_active' => true,
        ]);

        $this->adminToken = $this->admin->createToken('test')->plainTextToken;
    }

    private function adminHeaders(): array
    {
        return ['Authorization' => 'Bearer ' . $this->adminToken];
    }

    public function test_unauthenticated_and_non_admin_are_blocked(): void
    {
        $this->getJson('/api/admin/dashboard')->assertStatus(401);

        $customer = User::create([
            'name' => 'Regular User',
            'email' => 'user@example.com',
            'password' => Hash::make('Pass12345!'),
            'role' => 'customer',
            'is_active' => true,
        ]);
        $token = $customer->createToken('cust')->plainTextToken;

        $this->withHeaders(['Authorization' => 'Bearer ' . $token])
            ->getJson('/api/admin/dashboard')
            ->assertStatus(403);
    }

    public function test_admin_login_me_and_logout_flow(): void
    {
        $res = $this->postJson('/api/admin/login', [
            'email' => 'owner@manflagfitness.com',
            'password' => 'StrongPass123!',
        ])->assertOk()->assertJsonPath('success', true);

        $token = $res->json('token');
        $this->assertNotEmpty($token);

        $this->withHeaders(['Authorization' => 'Bearer ' . $token])
            ->getJson('/api/admin/me')
            ->assertOk()
            ->assertJsonPath('user.role', 'admin');

        $this->withHeaders(['Authorization' => 'Bearer ' . $token])
            ->postJson('/api/admin/logout')
            ->assertOk();
    }

    public function test_full_product_variant_order_inventory_payment_and_price_snapshot_flow(): void
    {
        Storage::fake('public');

        // 1. Create Category
        $catRes = $this->withHeaders($this->adminHeaders())
            ->postJson('/api/admin/categories', [
                'name' => 'Protein Supplements',
                'display_order' => 1,
                'is_active' => true,
            ])->assertCreated();
        $categoryId = $catRes->json('data.id');

        // 2. Create Product with Variants and Image
        $prodRes = $this->withHeaders($this->adminHeaders())
            ->post('/api/admin/products', [
                'category_id' => $categoryId,
                'name' => 'Gold Whey Protein',
                'sku' => 'MF-WHEY-001',
                'brand' => 'ManFlag Lab',
                'selling_price' => 2499,
                'original_price' => 2999,
                'has_variants' => 1,
                'low_stock_threshold' => 3,
                'is_featured' => 1,
                'variants' => json_encode([
                    [
                        'sku' => 'MF-WHEY-1KG-CHOC',
                        'label' => 'Chocolate - 1 KG',
                        'flavour' => 'Chocolate',
                        'weight' => '1 KG',
                        'selling_price' => 2499,
                        'stock_quantity' => 5,
                        'low_stock_threshold' => 3,
                    ],
                ]),
                'images' => [
                    UploadedFile::fake()->createWithContent(
                        'whey.png',
                        base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='),
                        'image/png'
                    ),
                ],
            ], ['Accept' => 'application/json'])->assertCreated();

        $productId = $prodRes->json('data.id');
        $variantId = $prodRes->json('data.variants.0.id');
        $slug = $prodRes->json('data.slug');

        // Cannot delete category with active product
        $this->withHeaders($this->adminHeaders())
            ->deleteJson("/api/admin/categories/{$categoryId}")
            ->assertStatus(422);

        // Public storefront lists product
        $this->getJson('/api/shop/products?search=Gold')
            ->assertOk()
            ->assertJsonPath('data.data.0.slug', $slug);

        // 3. Place Order (intentionally pass wrong price to verify backend ignores it)
        $orderRes = $this->postJson('/api/shop/orders', [
            'customer_name' => 'Rahul Patil',
            'customer_phone' => '+91 98765 43210',
            'items' => [
                [
                    'product_id' => $productId,
                    'product_variant_id' => $variantId,
                    'quantity' => 2,
                    'unit_price' => 1, // ignored!
                ],
            ],
        ])->assertCreated();

        $orderId = $orderRes->json('data.id');
        $orderNumber = $orderRes->json('data.order_number');
        $this->assertStringStartsWith('MF-', $orderNumber);
        $this->assertEquals(4998.00, (float) $orderRes->json('data.total_amount'));
        $this->assertEquals('reserved', $orderRes->json('data.stock_state'));

        // Over-ordering beyond available stock (5 - 2 = 3 left) fails with 422
        $this->postJson('/api/shop/orders', [
            'customer_name' => 'Amit',
            'customer_phone' => '9876500000',
            'items' => [
                ['product_id' => $productId, 'product_variant_id' => $variantId, 'quantity' => 4],
            ],
        ])->assertStatus(422);

        // 4. Confirm order -> deducts stock exactly once (5 -> 3, reserved 2 -> 0)
        $this->withHeaders($this->adminHeaders())
            ->putJson("/api/admin/orders/{$orderId}/status", ['order_status' => 'confirmed'])
            ->assertOk()
            ->assertJsonPath('data.stock_state', 'deducted');

        // Confirming again doesn't double-deduct
        $this->withHeaders($this->adminHeaders())
            ->putJson("/api/admin/orders/{$orderId}/status", ['order_status' => 'ready_for_pickup'])
            ->assertOk();

        $this->assertDatabaseHas('product_variants', [
            'id' => $variantId,
            'stock_quantity' => 3,
            'reserved_quantity' => 0,
        ]);

        // 5. Partial then full payment + complete order
        $this->withHeaders($this->adminHeaders())
            ->putJson("/api/admin/orders/{$orderId}/payment", [
                'amount' => 2000,
                'method' => 'upi',
            ])->assertOk()->assertJsonPath('data.payment_status', 'partially_paid');

        $this->withHeaders($this->adminHeaders())
            ->putJson("/api/admin/orders/{$orderId}/payment", [
                'amount' => 2998,
                'method' => 'cash',
            ])->assertOk()->assertJsonPath('data.payment_status', 'paid');

        $this->withHeaders($this->adminHeaders())
            ->putJson("/api/admin/orders/{$orderId}/status", ['order_status' => 'completed'])
            ->assertOk();

        // 6. Edit variant price -> historical order keeps 2499
        $this->withHeaders($this->adminHeaders())
            ->putJson("/api/admin/products/{$productId}", [
                'variants' => [
                    [
                        'id' => $variantId,
                        'sku' => 'MF-WHEY-1KG-CHOC',
                        'label' => 'Chocolate - 1 KG',
                        'selling_price' => 2799,
                        'stock_quantity' => 3,
                    ],
                ],
            ])->assertOk();

        $this->assertDatabaseHas('order_items', [
            'order_id' => $orderId,
            'unit_price' => 2499.00,
        ]);

        // 7. Cancel pending order releases reserved stock
        $pendingRes = $this->postJson('/api/shop/orders', [
            'customer_name' => 'Sagar',
            'customer_phone' => '9876511111',
            'items' => [
                ['product_id' => $productId, 'product_variant_id' => $variantId, 'quantity' => 1],
            ],
        ])->assertCreated();
        $pendingId = $pendingRes->json('data.id');

        $this->withHeaders($this->adminHeaders())
            ->putJson("/api/admin/orders/{$pendingId}/status", [
                'order_status' => 'cancelled',
                'note' => 'Customer changed mind',
            ])->assertOk()->assertJsonPath('data.stock_state', 'released');

        $this->assertDatabaseHas('product_variants', [
            'id' => $variantId,
            'stock_quantity' => 3,
            'reserved_quantity' => 0,
        ]);

        // 8. Dashboard reflects exact paid revenue (excludes cancelled order)
        $dash = $this->withHeaders($this->adminHeaders())
            ->getJson('/api/admin/dashboard')
            ->assertOk();

        $this->assertEquals(4998.00, (float) $dash->json('data.summary.total_paid_revenue'));
        $this->assertEquals(1, $dash->json('data.summary.completed_orders'));
        $this->assertEquals(1, $dash->json('data.summary.cancelled_orders'));

        // 9. Safe soft-delete preserves order history
        $this->withHeaders($this->adminHeaders())
            ->deleteJson("/api/admin/products/{$productId}")
            ->assertOk();

        $this->withHeaders($this->adminHeaders())
            ->getJson("/api/admin/orders/{$orderId}")
            ->assertOk()
            ->assertJsonPath('data.items.0.product_name', 'Gold Whey Protein');
    }

    public function test_inquiry_submission_and_conversion_to_order(): void
    {
        $cat = Category::create(['name' => 'Creatine', 'slug' => 'creatine', 'is_active' => true]);
        $prod = Product::create([
            'category_id' => $cat->id,
            'name' => 'Creatine Monohydrate 250g',
            'slug' => 'creatine-250g',
            'sku' => 'MF-CREAT-250',
            'selling_price' => 899,
            'stock_quantity' => 10,
            'low_stock_threshold' => 3,
            'is_active' => true,
            'is_visible' => true,
        ]);

        $inqRes = $this->postJson('/api/shop/inquiries', [
            'customer_name' => 'Nikhil',
            'customer_phone' => '9822001122',
            'product_id' => $prod->id,
            'message' => 'Is unflavoured available for pickup today?',
        ])->assertCreated();

        $inqId = $inqRes->json('data.id');
        $this->assertStringStartsWith('INQ-', $inqRes->json('data.inquiry_number'));

        $this->withHeaders($this->adminHeaders())
            ->postJson("/api/admin/inquiries/{$inqId}/convert", [
                'items' => [['product_id' => $prod->id, 'quantity' => 1]],
            ])->assertCreated();

        $this->assertDatabaseHas('inquiries', [
            'id' => $inqId,
            'status' => 'converted',
        ]);
    }

    public function test_featured_products_endpoint_respects_order_and_flags(): void
    {
        $cat = Category::create(['name' => 'Supplements', 'slug' => 'supplements', 'is_active' => true]);

        Product::create([
            'category_id' => $cat->id,
            'name' => 'Second Featured',
            'slug' => 'second-featured',
            'sku' => 'MF-F2',
            'selling_price' => 1500,
            'stock_quantity' => 10,
            'is_active' => true,
            'is_visible' => true,
            'is_featured' => true,
            'display_order' => 2,
        ]);

        Product::create([
            'category_id' => $cat->id,
            'name' => 'First Featured',
            'slug' => 'first-featured',
            'sku' => 'MF-F1',
            'selling_price' => 1200,
            'stock_quantity' => 10,
            'is_active' => true,
            'is_visible' => true,
            'is_featured' => true,
            'display_order' => 1,
        ]);

        Product::create([
            'category_id' => $cat->id,
            'name' => 'Hidden Featured',
            'slug' => 'hidden-featured',
            'sku' => 'MF-F3',
            'selling_price' => 900,
            'stock_quantity' => 10,
            'is_active' => false,
            'is_visible' => true,
            'is_featured' => true,
            'display_order' => 0,
        ]);

        Product::create([
            'category_id' => $cat->id,
            'name' => 'Non Featured',
            'slug' => 'non-featured',
            'sku' => 'MF-NF',
            'selling_price' => 500,
            'stock_quantity' => 10,
            'is_active' => true,
            'is_visible' => true,
            'is_featured' => false,
            'display_order' => 0,
        ]);

        $res = $this->getJson('/api/shop/featured-products')
            ->assertOk()
            ->assertJsonCount(2, 'data');

        $this->assertEquals('first-featured', $res->json('data.0.slug'));
        $this->assertEquals('second-featured', $res->json('data.1.slug'));
    }
}
