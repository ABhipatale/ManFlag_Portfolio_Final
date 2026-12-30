<?php

namespace App\Http\Controllers\Api\Shop;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Inquiry;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\StoreSetting;
use App\Services\OrderService;
use App\Support\Limits;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Validation\ValidationException;

class ShopController extends Controller
{
    public function __construct(
        private readonly OrderService $orderService
    ) {}

    public function settings(): JsonResponse
    {
        $map = StoreSetting::getAllMap();
        return response()->json([
            'success' => true,
            'data' => [
                'business_name' => $map['business_name'] ?? 'ManFlag Fitness',
                'shop_address' => $map['shop_address'] ?? '',
                'contact_number' => $map['contact_number'] ?? '',
                'secondary_contact_number' => $map['secondary_contact_number'] ?? '',
                'email' => $map['email'] ?? '',
                'opening_hours' => $map['opening_hours'] ?? '',
                'pickup_instructions' => $map['pickup_instructions'] ?? '',
                'currency_code' => $map['currency_code'] ?? 'INR',
                'currency_symbol' => $map['currency_symbol'] ?? '₹',
                'store_visible' => ($map['store_visible'] ?? '1') === '1',
            ],
        ]);
    }

    public function categories(): JsonResponse
    {
        $categories = Category::where('is_active', true)
            ->withCount(['products' => fn ($q) => $q->where('is_active', true)->where('is_visible', true)])
            ->orderBy('display_order')
            ->orderBy('name')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $categories,
        ]);
    }

    /** The owner can close the store from Settings. While closed, nothing is listed or sold. */
    private function isOpen(): bool
    {
        return StoreSetting::getValue('store_visible', '1') === '1';
    }

    /** Remove numbers only the owner should see. Customers get available_stock and stock_status. */
    private function publicView($products)
    {
        $private = ['stock_quantity', 'reserved_quantity', 'low_stock_threshold'];
        $items = $products instanceof Product ? [$products] : ($products instanceof LengthAwarePaginator ? $products->getCollection() : $products);

        foreach ($items as $product) {
            $product->makeHidden($private);
            $product->activeVariants->each->makeHidden($private);
        }

        return $products;
    }

    public function brands(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => $this->isOpen()
                ? Product::storefront()->whereNotNull('brand')->where('brand', '!=', '')->distinct()->orderBy('brand')->pluck('brand')
                : [],
        ]);
    }

    public function checkCart(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'items' => 'required|array|min:1|max:' . Limits::ORDER_LINES,
            'items.*.product_id' => 'required|integer',
            'items.*.product_variant_id' => 'nullable|integer',
            'items.*.quantity' => 'required|integer|min:1',
        ]);

        return response()->json([
            'success' => true,
            'store_open' => $this->isOpen(),
            'data' => $this->orderService->quote($validated['items']),
        ]);
    }

    public function featuredProducts(Request $request): JsonResponse
    {
        $limit = min(12, max(1, (int) $request->query('limit', 6)));

        $products = Product::storefront()
            ->with(['category:id,name,slug', 'images', 'activeVariants'])
            ->where('is_featured', true)
            ->orderBy('display_order', 'asc')
            ->latest()
            ->when(!$this->isOpen(), fn ($q) => $q->whereRaw('1 = 0'))
            ->limit($limit)
            ->get();

        return response()->json([
            'success' => true,
            'data' => $this->publicView($products),
        ]);
    }

    public function products(Request $request): JsonResponse
    {
        $query = Product::storefront()
            ->with(['category:id,name,slug', 'images', 'activeVariants'])
            ->when(!$this->isOpen(), fn ($q) => $q->whereRaw('1 = 0'));

        if ($search = trim((string) $request->query('search', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('brand', 'like', "%{$search}%")
                    ->orWhere('sku', 'like', "%{$search}%")
                    ->orWhere('short_description', 'like', "%{$search}%")
                    ->orWhereHas('category', fn ($c) => $c->where('name', 'like', "%{$search}%"));
            });
        }

        if ($categorySlug = $request->query('category')) {
            $query->whereHas('category', fn ($q) => $q->where('slug', $categorySlug));
        }

        if ($brand = $request->query('brand')) {
            $query->where('brand', $brand);
        }

        if ($request->filled('min_price')) {
            $query->where('selling_price', '>=', (float) $request->query('min_price'));
        }

        if ($request->filled('max_price')) {
            $query->where('selling_price', '<=', (float) $request->query('max_price'));
        }

        if ($request->boolean('featured')) {
            $query->where('is_featured', true);
        }

        if ($request->boolean('in_stock')) {
            $query->where(function ($q) {
                $q->where(function ($simple) {
                    $simple->where('has_variants', false)
                        ->whereRaw('(stock_quantity - reserved_quantity) > 0');
                })->orWhere(function ($variant) {
                    $variant->where('has_variants', true)
                        ->whereHas('variants', fn ($vq) => $vq->where('is_active', true)->whereRaw('(stock_quantity - reserved_quantity) > 0'));
                });
            });
        }

        $sort = $request->query('sort', 'newest');
        match ($sort) {
            'price_asc' => $query->orderBy('selling_price', 'asc'),
            'price_desc' => $query->orderBy('selling_price', 'desc'),
            'featured' => $query->orderByDesc('is_featured')->latest(),
            default => $query->latest(),
        };

        $perPage = min(48, max(1, (int) $request->query('per_page', 12)));
        $paginated = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $this->publicView($paginated),
        ]);
    }

    public function categoryProducts(string $slug, Request $request): JsonResponse
    {
        $category = Category::where('slug', $slug)->where('is_active', true)->firstOrFail();
        $request->merge(['category' => $slug]);
        $response = $this->products($request)->getData(true);
        $response['category'] = $category;

        return response()->json($response);
    }

    public function showProduct(string $slug): JsonResponse
    {
        $product = Product::storefront()
            ->with(['category:id,name,slug', 'images', 'activeVariants'])
            ->where('slug', $slug)
            ->when(!$this->isOpen(), fn ($q) => $q->whereRaw('1 = 0'))
            ->firstOrFail();

        $related = Product::storefront()
            ->with(['category:id,name,slug', 'images', 'activeVariants'])
            ->where('category_id', $product->category_id)
            ->where('id', '!=', $product->id)
            ->latest()
            ->limit(4)
            ->get();

        return response()->json([
            'success' => true,
            'data' => $this->publicView($product),
            'related' => $this->publicView($related),
        ]);
    }

    public function placeOrder(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'customer_name' => 'required|string|max:255',
            'customer_phone' => 'required|string|min:8|max:20',
            'customer_email' => 'nullable|email|max:255',
            'pickup_method' => 'nullable|in:gym_pickup,contact_for_pickup',
            'customer_note' => 'nullable|string|max:1000',
            'items' => 'required|array|min:1|max:' . Limits::ORDER_LINES,
            'items.*.product_id' => 'required|integer|exists:products,id',
            'items.*.product_variant_id' => 'nullable|integer|exists:product_variants,id',
            'items.*.quantity' => 'required|integer|min:1|max:50',
            'client_ref' => 'nullable|string|max:64',
        ]);

        if (!$this->isOpen()) {
            throw ValidationException::withMessages([
                'items' => ['The online store is closed right now. Please call the gym to order.'],
            ]);
        }

        $order = $this->orderService->createOrder($validated);

        return response()->json([
            'success' => true,
            'message' => 'Your order has been placed successfully! Please show your Order ID at ManFlag Fitness to collect and pay.',
            'data' => $order,
        ], 201);
    }

    public function lookupOrder(string $orderNumber, Request $request): JsonResponse
    {
        $validated = $request->validate([
            'phone' => 'required|string|min:8|max:20',
        ]);

        $normalized = \App\Models\Customer::normalizePhone($validated['phone']);
        $order = Order::with(['items'])
            ->where('order_number', $orderNumber)
            ->where('customer_phone', $normalized)
            ->firstOrFail()
            ->makeHidden(['customer_id', 'customer_phone', 'customer_email', 'customer_note', 'stock_state', 'created_from_inquiry_id']);

        return response()->json([
            'success' => true,
            'data' => $order,
        ]);
    }

    public function submitInquiry(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'customer_name' => 'required|string|max:255',
            'customer_phone' => 'required|string|min:8|max:20',
            'customer_email' => 'nullable|email|max:255',
            'product_id' => 'nullable|integer|exists:products,id',
            'product_variant_id' => 'nullable|integer|exists:product_variants,id',
            'product_name' => 'nullable|string|max:255',
            'variant_label' => 'nullable|string|max:255',
            'message' => 'required|string|min:5|max:1500',
        ]);

        // Two inquiries from a new number in the same instant: the second finds the customer on its retry
        $sameInstant = fn (\Throwable $e) => $e instanceof UniqueConstraintViolationException;
        $customer = retry(4, fn () => $this->orderService->upsertCustomer(
            $validated['customer_name'],
            $validated['customer_phone'],
            $validated['customer_email'] ?? null
        ), 50, $sameInstant);

        $product = !empty($validated['product_id']) ? Product::find($validated['product_id']) : null;
        $variant = !empty($validated['product_variant_id']) ? ProductVariant::find($validated['product_variant_id']) : null;

        $productName = $product?->name ?? ($validated['product_name'] ?? 'General Product Inquiry');
        $variantLabel = $variant?->label ?? ($validated['variant_label'] ?? null);

        $inquiry = retry(4, fn () => Inquiry::create([
            'inquiry_number' => $this->orderService->generateInquiryNumber(),
            'customer_id' => $customer->id,
            'product_id' => $product?->id,
            'product_variant_id' => $variant?->id,
            'customer_name' => $validated['customer_name'],
            'customer_phone' => $customer->phone,
            'product_name' => $productName,
            'variant_label' => $variantLabel,
            'message' => $validated['message'],
            'status' => Inquiry::STATUS_NEW,
        ]), 50, $sameInstant);

        return response()->json([
            'success' => true,
            'message' => 'Thank you! Your inquiry has been received. Our team will contact you shortly.',
            'data' => $inquiry,
        ], 201);
    }
}
