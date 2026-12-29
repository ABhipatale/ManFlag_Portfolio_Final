<?php

namespace Database\Seeders;

use App\Models\StoreSetting;
use Illuminate\Database\Seeder;

class StoreSettingsSeeder extends Seeder
{
    public function run(): void
    {
        $defaults = [
            ['key' => 'business_name', 'value' => 'ManFlag Fitness', 'group' => 'store'],
            ['key' => 'shop_address', 'value' => '63Q2+6XX Bus Stop, Karad - Dhebewadi Rd, near Kusur, Kusur, Maharashtra 415103', 'group' => 'store'],
            ['key' => 'contact_number', 'value' => '+91 97305 02098', 'group' => 'store'],
            ['key' => 'secondary_contact_number', 'value' => '085988 08598', 'group' => 'store'],
            ['key' => 'email', 'value' => 'waskeganesh890@gmail.com', 'group' => 'store'],
            ['key' => 'opening_hours', 'value' => 'Opens 4 PM', 'group' => 'store'],
            ['key' => 'pickup_instructions', 'value' => 'Please show your Order ID at the ManFlag Fitness front desk during opening hours to pay and collect your order.', 'group' => 'store'],
            ['key' => 'currency_code', 'value' => 'INR', 'group' => 'preferences'],
            ['key' => 'currency_symbol', 'value' => '₹', 'group' => 'preferences'],
            ['key' => 'default_low_stock_threshold', 'value' => '5', 'group' => 'preferences'],
            ['key' => 'store_visible', 'value' => '1', 'group' => 'preferences'],
            ['key' => 'reserve_stock_on_order', 'value' => '1', 'group' => 'preferences'],
        ];

        foreach ($defaults as $setting) {
            StoreSetting::firstOrCreate(
                ['key' => $setting['key']],
                ['value' => $setting['value'], 'group' => $setting['group']]
            );
        }
    }
}
