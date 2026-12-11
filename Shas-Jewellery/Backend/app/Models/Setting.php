<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;

class Setting extends Model
{
    use HasFactory;

    protected $fillable = ['key', 'value'];

    private const CACHE_KEY = 'app_settings_map_v1';
    private static ?array $requestCache = null;

    /**
     * Load all settings keyed by setting name (memoized per request + Laravel cache).
     */
    public static function allMap(): array
    {
        if (!app()->runningUnitTests() && self::$requestCache !== null) {
            return self::$requestCache;
        }

        try {
            $map = Cache::remember(self::CACHE_KEY, 300, function () {
                return self::query()->pluck('value', 'key')->all();
            });
        } catch (\Throwable) {
            $map = self::query()->pluck('value', 'key')->all();
        }

        if (!app()->runningUnitTests()) {
            self::$requestCache = $map;
        }

        return $map;
    }

    /**
     * Helper to retrieve a setting value with minimal database roundtrips.
     */
    public static function get($key, $default = null)
    {
        $map = self::allMap();
        return array_key_exists($key, $map) && $map[$key] !== null ? $map[$key] : $default;
    }

    /**
     * Helper to set/update a setting value and invalidate caches.
     */
    public static function set($key, $value)
    {
        $res = self::updateOrCreate(['key' => $key], ['value' => $value]);
        self::clearCache();
        return $res;
    }

    public static function clearCache(): void
    {
        self::$requestCache = null;
        try {
            Cache::forget(self::CACHE_KEY);
        } catch (\Throwable) {
            // Ignore cache clear failures
        }
    }
}
