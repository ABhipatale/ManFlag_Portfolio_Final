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
        ]);

        foreach ($validated['settings'] as $key => $value) {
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
