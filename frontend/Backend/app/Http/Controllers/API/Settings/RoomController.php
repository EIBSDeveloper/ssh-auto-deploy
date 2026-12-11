<?php

namespace App\Http\Controllers\API\Settings;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use App\Models\Room;
use Nette\Schema\Elements\Structure;

class RoomController extends Controller
{


     public function listRoom()
    {

      $Room = Room::where('status', '!=', 2)->select('name','id','status','description')->get();

        if (!$Room) {
            return response()->json([
                'status' => false,
                'message' => 'Room  Not found'
            ], 401);
        }

        return response()->json([
            'status'  =>  200,
            'message' => 'Room List successful',
            'data'    =>  $Room
        ], 200);
    }

    public function addRoom(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|min:3|max:255',
            'description' => 'nullable',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $user = $request->user();

            // Check duplicate mobile
            $existingcategory = Room::where('name', $request->name)->where('status', '!=', 2)->first();

            if ($existingcategory) {
                return response()->json([
                    'status' => 409,
                    'message' => 'Room already exists with this name',
                ], 409); // better status
            }

            $lead = Room::create([
                'name' => Ucfirst($request->name),
                'description' => $request->description,
                'created_by' => $user->staff_id ?? 0,
            ]);

            return response()->json([
                'status' => 200,
                'message' => 'Room created successfully',
                'data' => $lead
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to create Course Categeory',
                'error' => $e->getMessage()
            ], 500);
        }
    }

     public function updateRoom(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|min:3|max:255',
            'description' => 'nullable',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $user =  $request->user();
            $id   =  $request->id;

            //  Find lead
            $Room = Room::find($id);

            if (!$Room) {
                return response()->json([
                    'status' => 404,
                    'message' => 'Room not found'
                ], 404);
            }

            //  Check duplicate mobile (exclude current lead)
            $existingCategory = Room::where('name', $request->name)
                ->where('id', '!=', $id)
                ->first();

            if ($existingCategory) {
                return response()->json([
                    'status' => 409,
                    'message' => 'Another Room already exists with this name',
                ], 409);
            }

            //  Update lead
            $Room->update([
                'name'        => Ucfirst($request->name),
                'description' => $request->description,
                'updated_by'  => $user->staff_id ?? 0,
            ]);

            return response()->json([
                'status' => 200,
                'message' => 'Room updated successfully',
                'data' => $Room
              ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to update lead',
                'error' => $e->getMessage()
            ], 500);
        }
    }

     public function deleteRoom($id)
    {
        $Room = Room::find($id);

        if (!$Room) {
            return response()->json([
                'status' => false,
                'message' => 'Room not found'
            ], 404);
        }

        DB::beginTransaction();

        try {
            // Delete associated user
            $Room = Room::find($id);

            // Delete Room
            $Room->status = 2;
            $Room->updated_by = $user->staff_id ?? 1;
            $Room->update();


            DB::commit();

            return response()->json([
                'status' => true,
                'message' => 'Room deleted successfully'
            ], 200);

        } catch (\Exception $e) {
            DB::rollback();
            return response()->json([
                'status' => false,
                'message' => 'Failed to delete Room: ' . $e->getMessage()
            ], 500);
        }
    }

     public function updateRoomStatus(Request $request, $id)
    {
        $request->validate([
            'status' => 'required'
        ]);

        $Room = Room::find($id);
        $user = $request->user();
        if (!$Room) {
            return response()->json([
                'status' => false,
                'message' => 'Room not found'
            ], 404);
        }

        $Room->update([
            'status' => $request->status,
            'updated_by' => $user->staff_id ?? 1
        ]);

        return response()->json([
            'status' => true,
            'message' => 'Room status updated successfully',
            'data' => $Room
        ], 200);
    }

    public function RoomList()
    {
        try {

            $rooms = Room::where('status', 0)
                ->select('id', 'name')
                ->get();

            if ($rooms->isEmpty()) {
                return response()->json([
                    'status' => false,
                    'message' => 'Room Not found',
                    'data' => []
                ], 404);
            }

            return response()->json([
                'status'  => true,
                'message' => 'Room List successful',
                'data'    => $rooms
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => $e->getMessage()
            ], 500);
        }
    }


}
