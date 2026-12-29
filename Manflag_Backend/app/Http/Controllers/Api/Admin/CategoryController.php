<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Services\ImageUploadService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class CategoryController extends Controller
{
    public function __construct(
        private readonly ImageUploadService $imageUploadService
    ) {}

    public function index(): JsonResponse
    {
        $categories = Category::withCount(['products' => fn ($q) => $q->whereNull('deleted_at')])
            ->orderBy('display_order')
            ->orderBy('name')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $categories,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255|unique:categories,slug',
            'description' => 'nullable|string|max:1000',
            'display_order' => 'nullable|integer|min:0',
            'is_active' => 'nullable|boolean',
            'image' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:4096',
        ]);

        $slug = $validated['slug'] ?? Str::slug($validated['name']);
        $base = $slug;
        $counter = 1;
        while (Category::withTrashed()->where('slug', $slug)->exists()) {
            $slug = "{$base}-{$counter}";
            $counter++;
        }

        $imagePath = $request->hasFile('image')
            ? $this->imageUploadService->upload($request->file('image'), 'categories')
            : null;

        $category = Category::create([
            'name' => $validated['name'],
            'slug' => $slug,
            'description' => $validated['description'] ?? null,
            'image_path' => $imagePath,
            'display_order' => $validated['display_order'] ?? 0,
            'is_active' => array_key_exists('is_active', $validated) ? (bool) $validated['is_active'] : true,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Category created.',
            'data' => $category,
        ], 201);
    }

    public function update(Request $request, Category $category): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'slug' => "sometimes|nullable|string|max:255|unique:categories,slug,{$category->id}",
            'description' => 'nullable|string|max:1000',
            'display_order' => 'nullable|integer|min:0',
            'is_active' => 'nullable|boolean',
            'remove_image' => 'nullable|boolean',
            'image' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:4096',
        ]);

        if ($request->boolean('remove_image') && $category->image_path) {
            $this->imageUploadService->delete($category->image_path);
            $category->image_path = null;
        }

        if ($request->hasFile('image')) {
            if ($category->image_path) {
                $this->imageUploadService->delete($category->image_path);
            }
            $category->image_path = $this->imageUploadService->upload($request->file('image'), 'categories');
        }

        if (array_key_exists('name', $validated)) {
            $category->name = $validated['name'];
        }
        if (array_key_exists('slug', $validated) && $validated['slug']) {
            $category->slug = Str::slug($validated['slug']);
        }
        if (array_key_exists('description', $validated)) {
            $category->description = $validated['description'];
        }
        if (array_key_exists('display_order', $validated)) {
            $category->display_order = (int) $validated['display_order'];
        }
        if (array_key_exists('is_active', $validated)) {
            $category->is_active = (bool) $validated['is_active'];
        }

        $category->save();

        return response()->json([
            'success' => true,
            'message' => 'Category updated.',
            'data' => $category,
        ]);
    }

    public function destroy(Category $category): JsonResponse
    {
        $activeCount = $category->products()->where('is_active', true)->count();
        if ($activeCount > 0) {
            return response()->json([
                'success' => false,
                'message' => "Cannot delete category with {$activeCount} active product(s). Reassign or archive them first.",
            ], 422);
        }

        $category->delete();

        return response()->json([
            'success' => true,
            'message' => 'Category archived.',
        ]);
    }
}
