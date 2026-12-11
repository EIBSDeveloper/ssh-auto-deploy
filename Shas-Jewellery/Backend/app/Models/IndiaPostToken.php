<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class IndiaPostToken extends Model
{
    protected $fillable = [
        'account_key', 'access_token', 'refresh_token', 'id_token',
        'access_expires_at', 'refresh_expires_at',
    ];

    protected $hidden = ['access_token', 'refresh_token', 'id_token'];

    protected $casts = [
        'access_token' => 'encrypted',
        'refresh_token' => 'encrypted',
        'id_token' => 'encrypted',
        'access_expires_at' => 'datetime',
        'refresh_expires_at' => 'datetime',
    ];
}
