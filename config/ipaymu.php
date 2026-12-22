<?php

return [
    'va' => env('IPAYMU_VA', ''),
    'api_key' => env('IPAYMU_API_KEY', ''),
    'is_production' => (bool) env('IPAYMU_IS_PRODUCTION', false),
];
