<?php

return [

    // First owner account, created by `php artisan db:seed`. Read through config so it
    // still works after `php artisan config:cache`, where env() returns null.
    'admin' => [
        'name' => env('ADMIN_NAME', 'ManFlag Admin'),
        'email' => env('ADMIN_EMAIL'),
        'password' => env('ADMIN_PASSWORD'),
    ],

];
