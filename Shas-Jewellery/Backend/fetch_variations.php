<?php
require __DIR__.'/vendor/autoload.php';
$app = require_once __DIR__.'/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

$parent = \App\Models\Product::where('type', 'variable')->where('name', 'Rangoli Set')->first();
$variations = \App\Models\Product::where('type', 'variation')->where('name', 'like', 'Rangoli Set%')->get();

echo json_encode([
    'Variable Product' => [
        'id' => $parent->id,
        'name' => $parent->name,
        'type' => $parent->type,
    ],
    'Its Variations' => $variations->map(function($v) {
        return [
            'id' => $v->id,
            'name' => $v->name,
            'type' => $v->type,
            'web_qty' => $v->web_qty,
        ];
    })->toArray()
], JSON_PRETTY_PRINT);
