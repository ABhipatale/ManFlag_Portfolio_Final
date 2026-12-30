<?php

use App\Models\User;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('shop:admin {email : Login email of the owner}', function (string $email) {
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $this->error('That is not a valid email address.');
        return 1;
    }

    $password = (string) $this->secret('New password (at least 8 characters)');
    if (strlen($password) < 8 || $password !== (string) $this->secret('Type it again')) {
        $this->error('The password is too short, or the two did not match. Nothing was changed.');
        return 1;
    }

    $user = User::firstOrNew(['email' => $email], ['name' => config('shop.admin.name'), 'role' => 'admin']);
    $user->fill(['password' => $password, 'is_active' => true])->save();
    $user->tokens()->delete(); // sign out every device

    $this->info($user->wasRecentlyCreated ? 'Admin account created.' : 'Password changed. Please log in again.');
})->purpose('Create an admin account, or set a new password for one');
