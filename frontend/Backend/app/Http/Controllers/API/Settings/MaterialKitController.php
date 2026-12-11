<?php

namespace App\Http\Controllers\API\Settings;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use App\Models\MaterialKit;

class MaterialKitController extends Controller
{
    public function listMaterialKit()
    {
        $MaterialKit = MaterialKit::where('status', '!=', 2)
            ->select('name', 'items', 'id', 'status', 'description','total_qty','item_types')
            ->get();

        // Decode items JSON for each record
        $MaterialKit = $MaterialKit->map(function($kit) {
            $kit->items = json_decode($kit->items, true) ?? [];
            return $kit;
        });

        return response()->json([
            'status'  => 200,
            'message' => 'Material Kit List successful',
            'data'    => $MaterialKit
        ], 200);
    }

    public function addMaterialKit(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|min:3|max:255',
            'description' => 'nullable',
            'items' => 'required|array|min:1',
            'items.*.name' => 'required|string|min:1',
            'items.*.qty' => 'required|integer|min:1',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $user = $request->user();

            // Check duplicate name
            $existingCategory = MaterialKit::where('name', $request->name)->where('status', '!=', 2)->first();

            if ($existingCategory) {
                return response()->json([
                    'status' => 409,
                    'message' => 'Material Kit already exists with this name',
                ], 409);
            }

            // Calculate total quantity
            $totalQty = collect($request->items)->sum('qty');
            $itemTypes = count($request->items);

            $MaterialKit = MaterialKit::create([
                'name' => ucfirst($request->name),
                'description' => $request->description,
                'items' => json_encode($request->items),
                'total_qty' => $totalQty,
                'item_types' => $itemTypes,
                'created_by' => $user->staff_id ?? 0,
            ]);

            // Decode items for response
            $MaterialKit->items = json_decode($MaterialKit->items, true);

            return response()->json([
                'status' => 200,
                'message' => 'Material Kit created successfully',
                'data' => $MaterialKit
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to create Material Kit',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function updateMaterialKit(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'id' => 'required|exists:material_kits,id',
            'name' => 'required|string|min:3|max:255',
            'description' => 'nullable',
            'items' => 'required|array|min:1',
            'items.*.name' => 'required|string|min:1',
            'items.*.qty' => 'required|integer|min:1',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $user = $request->user();
            $id = $request->id;

            $MaterialKit = MaterialKit::find($id);

            if (!$MaterialKit) {
                return response()->json([
                    'status' => 404,
                    'message' => 'Material Kit not found'
                ], 404);
            }

            // Check duplicate name (exclude current)
            $existingCategory = MaterialKit::where('name', $request->name)
                ->where('id', '!=', $id)
                ->first();

            if ($existingCategory) {
                return response()->json([
                    'status' => 409,
                    'message' => 'Another Material Kit already exists with this name',
                ], 409);
            }

            // Calculate total quantity
            $totalQty = collect($request->items)->sum('qty');
            $itemTypes = count($request->items);

            $MaterialKit->update([
                'name' => ucfirst($request->name),
                'description' => $request->description,
                'items' => json_encode($request->items),
                'total_qty' => $totalQty,
                'item_types' => $itemTypes,
                'updated_by' => $user->staff_id ?? 0,
            ]);

            // Decode items for response
            $MaterialKit->items = json_decode($MaterialKit->items, true);

            return response()->json([
                'status' => 200,
                'message' => 'Material Kit updated successfully',
                'data' => $MaterialKit
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to update Material Kit',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function deleteMaterialKit(Request $request, $id)
    {
        $MaterialKit = MaterialKit::find($id);

        if (!$MaterialKit) {
            return response()->json([
                'status' => false,
                'message' => 'Material Kit not found'
            ], 404);
        }

        DB::beginTransaction();

        try {
            $user = $request->user();

            $MaterialKit->status = 2;
            $MaterialKit->updated_by = $user->staff_id ?? 1;
            $MaterialKit->update();

            DB::commit();

            return response()->json([
                'status' => true,
                'message' => 'Material Kit deleted successfully'
            ], 200);

        } catch (\Exception $e) {
            DB::rollback();
            return response()->json([
                'status' => false,
                'message' => 'Failed to delete Material Kit: ' . $e->getMessage()
            ], 500);
        }
    }

    public function updateMaterialKitStatus(Request $request, $id)
    {
        $request->validate([
            'status' => 'required|in:0,1'
        ]);

        $MaterialKit = MaterialKit::find($id);
        $user = $request->user();

        if (!$MaterialKit) {
            return response()->json([
                'status' => false,
                'message' => 'Material Kit not found'
            ], 404);
        }

        $MaterialKit->update([
            'status' => $request->status,
            'updated_by' => $user->staff_id ?? 1
        ]);

        return response()->json([
            'status' => true,
            'message' => 'Material Kit status updated successfully',
            'data' => $MaterialKit
        ], 200);
    }

    public function materialKitList()
    {
        $materialKit = MaterialKit::where('status', 1)
            ->select('name', 'id')
            ->get();

        return response()->json([
            'status'  => 200,
            'message' => 'Material Kit List successful',
            'data'    => $materialKit
        ], 200);
    }
}
