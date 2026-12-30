<?php

return [

    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['*'],

    // Pages on a developer's own computer may use the API only outside production
    'allowed_origins' => array_values(array_unique(array_filter([
        env('FRONTEND_URL'),
        'https://manflagfitness.com',
        'https://www.manflagfitness.com',
        ...(env('APP_ENV') === 'production' ? [] : [
            'http://localhost:5173',
            'http://localhost:5174',
            'http://localhost:3000',
        ]),
    ]))),

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 7200,

    // Using Sanctum Bearer token authentication across separate frontend/API domains
    'supports_credentials' => false,

];
