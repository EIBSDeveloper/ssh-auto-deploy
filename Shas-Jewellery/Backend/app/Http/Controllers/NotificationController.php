<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Notification;

class NotificationController extends Controller
{
    //
    public function index()
    {
        $notifications = Notification::orderBy('created_at', 'desc')->limit(50)->get();
        return response()->json([
            'success' => true,
            'data' => $notifications
        ]);
    }

    public function markAsRead()
    {
        Notification::where('is_read', false)->update(['is_read' => true]);
        return response()->json(['success' => true]);
    }

    public function clear()
    {
        Notification::truncate();
        return response()->json(['success' => true]);
    }
}
