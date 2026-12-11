<?php

namespace App\Http\Controllers;

use App\Models\ProductAddon;
use Illuminate\Http\Request;

class ProductAddonController extends Controller
{
    /**
     * Get list of addons, optionally filtered by product_id.
     */
    public function index(Request $request)
    {
        $productId = $request->query('product_id');

        $query = ProductAddon::query();

        if ($productId) {
            $query->where(function ($q) use ($productId) {
                $q->where('product_id', $productId)
                  ->orWhereNull('product_id');
            });
        }

        $addons = $query->orderBy('id', 'desc')->get();

        return response()->json([
            'success' => true,
            'data' => $addons,
        ]);
    }

    /**
     * Store or update an addon.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'product_id' => 'nullable|integer|exists:products,id',
            'name' => 'required|string|max:255',
            'price' => 'required|numeric|min:0',
        ]);

        // Find existing with same name for this product or create new
        $addon = ProductAddon::updateOrCreate(
            [
                'product_id' => $validated['product_id'] ?? null,
                'name' => trim($validated['name']),
            ],
            [
                'price' => $validated['price'],
            ]
        );

        return response()->json([
            'success' => true,
            'message' => 'Add-on saved successfully',
            'data' => $addon,
        ], 201);
    }

    /**
     * Delete an addon.
     */
    public function destroy($id)
    {
        $addon = ProductAddon::findOrFail($id);
        $addon->delete();

        return response()->json([
            'success' => true,
            'message' => 'Add-on deleted successfully',
        ]);
    }
}
