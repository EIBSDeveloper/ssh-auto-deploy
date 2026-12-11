<?php
require __DIR__.'/vendor/autoload.php';
$app = require_once __DIR__.'/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

$v = \App\Models\Product::where('name', 'Combo-1')->first();
echo json_encode($v->toArray(), JSON_PRETTY_PRINT);
