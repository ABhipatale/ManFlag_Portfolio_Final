<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Database\Seeder;

/**
 * Local testing seeder ONLY — NOT called by DatabaseSeeder.
 * Run manually: php artisan db:seed --class=DemoShopSeeder
 */
class DemoShopSeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            'protein' => Category::firstOrCreate(
                ['slug' => 'protein-supplements'],
                [
                    'name' => 'Protein Supplements',
                    'description' => 'Whey protein powders and mass gainers available for gym pickup.',
                    'display_order' => 1,
                    'is_active' => true,
                ]
            ),
            'creatine' => Category::firstOrCreate(
                ['slug' => 'creatine-performance'],
                [
                    'name' => 'Creatine & Performance',
                    'description' => 'Creatine monohydrate and amino acid recovery blends.',
                    'display_order' => 2,
                    'is_active' => true,
                ]
            ),
            'preworkout' => Category::firstOrCreate(
                ['slug' => 'pre-workout'],
                [
                    'name' => 'Pre-Workout',
                    'description' => 'Energy and focus formulas for intense training sessions.',
                    'display_order' => 3,
                    'is_active' => true,
                ]
            ),
            'accessories' => Category::firstOrCreate(
                ['slug' => 'gym-accessories'],
                [
                    'name' => 'Gym Accessories',
                    'description' => 'Lifting belts, shakers, gloves, and training essentials.',
                    'display_order' => 4,
                    'is_active' => true,
                ]
            ),
        ];

        $products = [
            [
                'category' => 'protein',
                'sku' => 'MF-WHEY-BASE',
                'name' => 'Whey Protein Isolate Blend',
                'slug' => 'whey-protein-isolate-blend',
                'brand' => 'ManFlag Select',
                'short_description' => 'Fast-mixing whey protein blend for post-workout recovery.',
                'description' => "Test catalog item for ManFlag Fitness Store.\nAvailable in multiple flavours and tub sizes for direct pickup at the gym front desk.",
                'selling_price' => 2499.00,
                'original_price' => 2999.00,
                'stock_quantity' => 0,
                'low_stock_threshold' => 4,
                'has_variants' => true,
                'weight' => '1 KG / 2 KG',
                'serving_size' => '30 g',
                'product_type' => 'Whey Protein',
                'is_featured' => true,
                'display_order' => 1,
                'image' => 'products/demo-whey.jpg',
                'variants' => [
                    ['sku' => 'MF-WHEY-CHOC-1KG', 'label' => 'Chocolate - 1 KG', 'flavour' => 'Chocolate', 'weight' => '1 KG', 'selling_price' => 2499.00, 'original_price' => 2999.00, 'stock_quantity' => 12, 'low_stock_threshold' => 3],
                    ['sku' => 'MF-WHEY-CHOC-2KG', 'label' => 'Chocolate - 2 KG', 'flavour' => 'Chocolate', 'weight' => '2 KG', 'selling_price' => 4699.00, 'original_price' => 5499.00, 'stock_quantity' => 8, 'low_stock_threshold' => 3],
                    ['sku' => 'MF-WHEY-VAN-1KG', 'label' => 'Vanilla - 1 KG', 'flavour' => 'Vanilla', 'weight' => '1 KG', 'selling_price' => 2499.00, 'original_price' => 2999.00, 'stock_quantity' => 2, 'low_stock_threshold' => 3],
                ],
            ],
            [
                'category' => 'creatine',
                'sku' => 'MF-CREAT-250',
                'name' => 'Creatine Monohydrate',
                'slug' => 'creatine-monohydrate-250g',
                'brand' => 'ManFlag Select',
                'short_description' => 'Unflavoured micronized creatine monohydrate powder.',
                'description' => "Test catalog item for ManFlag Fitness Store.\nEasy to mix with water or protein shakes. Collect directly from the gym.",
                'selling_price' => 899.00,
                'original_price' => 1199.00,
                'stock_quantity' => 18,
                'low_stock_threshold' => 5,
                'has_variants' => false,
                'weight' => '250 g',
                'serving_size' => '3 g',
                'product_type' => 'Creatine',
                'is_featured' => true,
                'display_order' => 2,
                'image' => 'products/demo-creatine.jpg',
                'variants' => [],
            ],
            [
                'category' => 'preworkout',
                'sku' => 'MF-PRE-BASE',
                'name' => 'Ignite Pre-Workout',
                'slug' => 'ignite-pre-workout',
                'brand' => 'CoreLab',
                'short_description' => 'Pre-training formula available in two refreshing flavours.',
                'description' => "Test catalog item for ManFlag Fitness Store.\nMix one scoop with chilled water before training. Check flavour availability at pickup.",
                'selling_price' => 1299.00,
                'original_price' => 1699.00,
                'stock_quantity' => 0,
                'low_stock_threshold' => 4,
                'has_variants' => true,
                'weight' => '240 g',
                'serving_size' => '8 g',
                'product_type' => 'Pre-Workout',
                'is_featured' => true,
                'display_order' => 3,
                'image' => 'products/demo-preworkout.jpg',
                'variants' => [
                    ['sku' => 'MF-PRE-FP-30', 'label' => 'Fruit Punch - 30 Servings', 'flavour' => 'Fruit Punch', 'size' => '30 Servings', 'selling_price' => 1299.00, 'original_price' => 1699.00, 'stock_quantity' => 9, 'low_stock_threshold' => 3],
                    ['sku' => 'MF-PRE-BR-30', 'label' => 'Blue Raspberry - 30 Servings', 'flavour' => 'Blue Raspberry', 'size' => '30 Servings', 'selling_price' => 1299.00, 'original_price' => 1699.00, 'stock_quantity' => 6, 'low_stock_threshold' => 3],
                ],
            ],
            [
                'category' => 'protein',
                'sku' => 'MF-MASS-3KG',
                'name' => 'Mass Gainer Pro 3 KG',
                'slug' => 'mass-gainer-pro-3kg',
                'brand' => 'IronPeak',
                'short_description' => 'High-calorie protein and carb blend for bulking goals.',
                'description' => "Test catalog item for ManFlag Fitness Store.\nDesigned for members focused on structured weight gain and strength programs.",
                'selling_price' => 2899.00,
                'original_price' => 3499.00,
                'stock_quantity' => 7,
                'low_stock_threshold' => 3,
                'has_variants' => false,
                'weight' => '3 KG',
                'serving_size' => '100 g',
                'product_type' => 'Mass Gainer',
                'is_featured' => true,
                'display_order' => 4,
                'image' => 'products/demo-whey.jpg',
                'variants' => [],
            ],
            [
                'category' => 'creatine',
                'sku' => 'MF-BCAA-300',
                'name' => 'BCAA Recovery Blend',
                'slug' => 'bcaa-recovery-blend',
                'brand' => 'CoreLab',
                'short_description' => 'Intra-workout amino acid drink mix.',
                'description' => "Test catalog item for ManFlag Fitness Store.\nLow-stock sample item to test dashboard alerts and stock restocking.",
                'selling_price' => 1099.00,
                'original_price' => 1499.00,
                'stock_quantity' => 3,
                'low_stock_threshold' => 5,
                'has_variants' => false,
                'weight' => '300 g',
                'serving_size' => '10 g',
                'product_type' => 'BCAA',
                'is_featured' => false,
                'display_order' => 5,
                'image' => 'products/demo-creatine.jpg',
                'variants' => [],
            ],
            [
                'category' => 'accessories',
                'sku' => 'MF-BELT-BASE',
                'name' => 'Leather Lifting Belt',
                'slug' => 'leather-lifting-belt',
                'brand' => 'ManFlag Gear',
                'short_description' => 'Heavy-duty leather belt for squats and deadlifts.',
                'description' => "Test catalog item for ManFlag Fitness Store.\nAvailable in Medium and Large sizes for pickup at the gym.",
                'selling_price' => 1499.00,
                'original_price' => 1899.00,
                'stock_quantity' => 0,
                'low_stock_threshold' => 2,
                'has_variants' => true,
                'product_type' => 'Gym Belt',
                'is_featured' => false,
                'display_order' => 6,
                'image' => 'products/demo-belt.jpg',
                'variants' => [
                    ['sku' => 'MF-BELT-M', 'label' => 'Size M (30–34 in)', 'size' => 'M', 'selling_price' => 1499.00, 'original_price' => 1899.00, 'stock_quantity' => 5, 'low_stock_threshold' => 2],
                    ['sku' => 'MF-BELT-L', 'label' => 'Size L (34–38 in)', 'size' => 'L', 'selling_price' => 1499.00, 'original_price' => 1899.00, 'stock_quantity' => 0, 'low_stock_threshold' => 2],
                ],
            ],
        ];

        foreach ($products as $item) {
            $product = Product::updateOrCreate(
                ['slug' => $item['slug']],
                [
                    'category_id' => $categories[$item['category']]->id,
                    'sku' => $item['sku'],
                    'name' => $item['name'],
                    'brand' => $item['brand'],
                    'short_description' => $item['short_description'],
                    'description' => $item['description'],
                    'selling_price' => $item['selling_price'],
                    'original_price' => $item['original_price'],
                    'stock_quantity' => $item['stock_quantity'],
                    'low_stock_threshold' => $item['low_stock_threshold'],
                    'has_variants' => $item['has_variants'],
                    'weight' => $item['weight'] ?? null,
                    'serving_size' => $item['serving_size'] ?? null,
                    'product_type' => $item['product_type'] ?? null,
                    'is_active' => true,
                    'is_featured' => $item['is_featured'],
                    'display_order' => $item['display_order'],
                    'is_visible' => true,
                ]
            );

            if ($product->images()->count() === 0) {
                $product->images()->create([
                    'image_path' => $item['image'],
                    'alt_text' => $product->name,
                    'is_primary' => true,
                    'sort_order' => 0,
                ]);
            }

            foreach ($item['variants'] as $v) {
                $product->variants()->updateOrCreate(
                    ['sku' => $v['sku']],
                    [
                        'label' => $v['label'],
                        'flavour' => $v['flavour'] ?? null,
                        'size' => $v['size'] ?? null,
                        'weight' => $v['weight'] ?? null,
                        'selling_price' => $v['selling_price'],
                        'original_price' => $v['original_price'] ?? null,
                        'stock_quantity' => $v['stock_quantity'],
                        'low_stock_threshold' => $v['low_stock_threshold'] ?? 3,
                        'is_active' => true,
                    ]
                );
            }
        }
    }
}
