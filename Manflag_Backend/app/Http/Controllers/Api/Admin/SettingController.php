<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\StoreSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SettingController extends Controller
{
    private const ALLOWED_KEYS = [
        'business_name' => 'store',
        'shop_address' => 'store',
        'contact_number' => 'store',
        'secondary_contact_number' => 'store',
        'email' => 'store',
        'opening_hours' => 'store',
        'pickup_instructions' => 'store',
        'currency_code' => 'preferences',
        'currency_symbol' => 'preferences',
        'default_low_stock_threshold' => 'preferences',
        'store_visible' => 'preferences',
        'reserve_stock_on_order' => 'preferences',
    ];

    public function index(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => StoreSetting::getAllMap(),
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'settings' => 'required|array',
            'settings.business_name' => 'sometimes|required|string|max:255',
            'settings.contact_number' => 'nullable|string|max:25',
            'settings.secondary_contact_number' => 'nullable|string|max:25',
            'settings.email' => 'nullable|email|max:255',
            'settings.opening_hours' => 'nullable|string|max:255',
            'settings.shop_address' => 'nullable|string|max:500',
            'settings.pickup_instructions' => 'nullable|string|max:1000',
            'settings.currency_code' => 'sometimes|required|string|max:3',
            'settings.currency_symbol' => 'sometimes|required|string|max:5',
            'settings.store_visible' => 'sometimes|required|boolean',
            'settings.reserve_stock_on_order' => 'sometimes|required|boolean',
            'settings.default_low_stock_threshold' => 'nullable|integer|min:0|max:9999',
        ]);

        foreach ($request->input('settings') as $key => $value) {
            if (!array_key_exists($key, self::ALLOWED_KEYS)) {
                continue;
            }
            StoreSetting::setValue($key, is_bool($value) ? ($value ? '1' : '0') : ($value !== null ? (string) $value : ''), self::ALLOWED_KEYS[$key]);
        }

        return response()->json([
            'success' => true,
            'message' => 'Store settings saved.',
            'data' => StoreSetting::getAllMap(),
        ]);
    }
}
