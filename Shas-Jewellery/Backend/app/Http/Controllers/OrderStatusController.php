<?php

namespace App\Http\Controllers;

use App\Models\OrderStatus;
use Illuminate\Http\Request;

class OrderStatusController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        $statuses = OrderStatus::all();
        return response()->json([
            'success' => true,
            'data' => $statuses
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'textColor' => 'required|string|max:7',
            'bgColor' => 'required|string|max:7',
            'status' => 'boolean',
        ]);

        $status = OrderStatus::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Order status created successfully',
            'data' => $status
        ], 201);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, $id)
    {
        $status = OrderStatus::findOrFail($id);

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'description' => 'nullable|string',
            'textColor' => 'sometimes|string|max:7',
            'bgColor' => 'sometimes|string|max:7',
            'status' => 'sometimes|boolean',
        ]);

        $status->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Order status updated successfully',
            'data' => $status
        ]);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy($id)
    {
        $status = OrderStatus::findOrFail($id);
        $status->delete();

        return response()->json([
            'success' => true,
            'message' => 'Order status deleted successfully'
        ]);
    }
}
