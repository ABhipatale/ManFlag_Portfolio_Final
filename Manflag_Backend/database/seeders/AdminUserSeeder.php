<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class AdminUserSeeder extends Seeder
{
    /** Creates the first owner account. An existing account is never changed, so seeding again is safe. */
    public function run(): void
    {
        $admin = config('shop.admin');

        if (!$admin['email'] || !$admin['password']) {
            $this->command?->warn('No admin created: run "php artisan shop:admin", or set ADMIN_EMAIL and ADMIN_PASSWORD in .env.');
            return;
        }

        User::firstOrCreate(
            ['email' => $admin['email']],
            [
                'name' => $admin['name'],
                'password' => $admin['password'],
                'role' => 'admin',
                'is_active' => true,
            ]
        );
    }
}
