<?php

namespace App\Http\Controllers;

use App\Models\Order;
use Illuminate\Http\Request;

class LiveStreamController extends Controller
{
    /**
     * Non-blocking endpoint for order synchronization.
     */
    public function stream(Request $request)
    {
        // If client requests SSE stream, return immediate event and finish cleanly
        if ($request->header('Accept') === 'text/event-stream' || $request->has('sse')) {
            return response()->stream(function () {
                $lastMaxId = Order::max('id') ?: 0;
                echo "data: {\"last_order_id\": {$lastMaxId}}\n\n";
                @ob_flush();
                @flush();
            }, 200, [
                'Content-Type' => 'text/event-stream',
                'Cache-Control' => 'no-cache, no-transform',
                'Connection' => 'close',
                'X-Accel-Buffering' => 'no',
            ]);
        }

        // Standard instant JSON response
        $lastMaxId = Order::max('id') ?: 0;
        return response()->json([
            'success' => true,
            'last_order_id' => $lastMaxId,
            'timestamp' => now()->toIso8601String(),
        ]);
    }
}
