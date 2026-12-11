<?php

namespace App\Http\Controllers\API\Training;

use App\Http\Controllers\Controller;
use App\Models\Staff;
use App\Models\Batch;
use App\Models\Schedule;
use Illuminate\Http\Request;
use Carbon\Carbon;

class FreeSlotController extends Controller
{
    public function freeSlotList(Request $request)
{
    $user = $request->user();
    $selectedDate = $request->date ? Carbon::parse($request->date) : Carbon::today();

    // ==================== DEBUG SECTION START ====================


    // Check if date exists in schedule table
    $scheduleCheck = Schedule::whereDate('date', $selectedDate)->count();

    // Check schedule statuses
    $scheduleStatusCounts = Schedule::whereDate('date', $selectedDate)
        ->selectRaw('status, count(*) as count')
        ->groupBy('status')
        ->pluck('count', 'status')
        ->toArray();

    // ==================== DEBUG SECTION END ====================

    $query = Staff::with(['role_permissions:id,role_name'])
        ->where('branch_ids', $user->branch_id)
        ->where('department_id', 5)
        ->whereNotIn('status', [1, 2]);

    // Debug: Check total staff before search


    // Search functionality
    if ($request->filled('search')) {
        $search = $request->search;
        $query->where(function ($q) use ($search) {
            $q->where('staff_name', 'like', "%{$search}%")
              ->orWhereHas('role_permissions', function ($roleQ) use ($search) {
                  $roleQ->where('role_name', 'like', "%{$search}%");
              })
              ->orWhereHas('batches', function ($batchQ) use ($search) {
                  $batchQ->where('batch_name', 'like', "%{$search}%");
              })
              ->orWhere('skills', 'like', "%{$search}%");
        });
    }

    // Pagination
    $perPage = $request->per_page ?? 25;
    $staffMembers = $query->paginate($perPage);

    // Debug: Check paginated results


    // Transform data to include slots
    $staffMembers->getCollection()->transform(function ($staff) use ($selectedDate) {
        // ==================== DEBUG FOR EACH STAFF ====================


        // Get schedules directly for this staff on the selected date
        $schedules = Schedule::where('staff_id', $staff->id)
            ->whereDate('date', $selectedDate)
            ->where('status', '!=', 3) // Exclude cancelled
            ->with(['batch:id,batch_name,start_time,end_time'])
            ->get();





        // Check if schedule table has this staff_id at all
        $allStaffSchedules = Schedule::where('staff_id', $staff->id)->count();


        // Check schedules for this staff on other dates
        $otherDateSchedules = Schedule::where('staff_id', $staff->id)
            ->whereDate('date', '!=', $selectedDate)
            ->orderBy('date', 'desc')
            ->limit(5)
            ->get(['id', 'date', 'status']);

        // ==================== END DEBUG FOR EACH STAFF ====================

        // Generate time slots from 9 AM to 6 PM
        $slots = $this->generateTimeSlots($schedules, $selectedDate);

        // Debug slots
        \Log::info("Staff ID {$staff->id} - Generated slots:", [
            'total_slots' => count($slots),
            'slot_details' => array_map(function($slot) {
                return [
                    'time' => $slot['time'] ?? 'N/A',
                    'status' => $slot['status'],
                    'batch' => $slot['batch_name'] ?? null,
                ];
            }, $slots)
        ]);

        // Count stats
        $totalSlots = count($slots);
        $freeSlots = count(array_filter($slots, fn($slot) => $slot['status'] === 'free'));
        $fullSlots = count(array_filter($slots, fn($slot) => $slot['status'] === 'full'));

        // Fix skills - handle both JSON and comma-separated formats
        $skills = [];
        if ($staff->skills) {
            $decoded = json_decode($staff->skills, true);
            if (json_last_error() === JSON_ERROR_NONE && is_array($decoded)) {
                $skills = $decoded;
            } else {
                $skills = explode(',', $staff->skills);
            }
            $skills = array_map('trim', $skills);
            $skills = array_filter($skills, fn($skill) => !empty($skill));
            $skills = array_values($skills);
        }

        return [
            'id' => $staff->id,
            'name' => $staff->staff_name,
            'avatar' => $staff->staff_pic ? asset('storage/' . $staff->staff_pic) : null,
            'role' => $staff->role_permissions->role_name ?? 'N/A',
            'skills' => $skills,
            'stats' => [
                'total' => $totalSlots,
                'free' => $freeSlots,
                'full' => $fullSlots,
            ],
            'slots' => $slots
        ];
    });

    \Log::info('=== FREE SLOT LIST DEBUG END ===');

    return response()->json([
        'status' => true,
        'message' => 'Free slots retrieved successfully',
        'data' => $staffMembers
    ], 200);
}

    /**
     * Generate time slots from 9 AM to 6 PM based on schedules
     */
    private function generateTimeSlots($schedules, $date)
    {
        $slots = [];
        $startHour = 9; // 9 AM
        $endHour = 18; // 6 PM



        // Create 1-hour slot intervals
        for ($hour = $startHour; $hour < $endHour; $hour++) {
            $slotStart = Carbon::parse($date)->setTime($hour, 0, 0);
            $slotEnd = Carbon::parse($date)->setTime($hour + 1, 0, 0);

            $slotKey = $slotStart->format('g:i A') . ' - ' . $slotEnd->format('g:i A');



            // Check if any schedule occupies this time slot
            $occupiedBatches = []; // For multiple batches in same slot

            foreach ($schedules as $schedule) {
                if (!$schedule->batch) {

                    continue;
                }

                $batchStart = Carbon::parse($schedule->batch->start_time);
                $batchEnd = Carbon::parse($schedule->batch->end_time);



                // Check if this slot overlaps with batch timing
                $slotStartTime = $slotStart->format('H:i');
                $slotEndTime = $slotEnd->format('H:i');
                $batchStartTime = $batchStart->format('H:i');
                $batchEndTime = $batchEnd->format('H:i');

                $isConflict = false;

                // Check various overlap conditions
                if ($slotStartTime >= $batchStartTime && $slotStartTime < $batchEndTime) {

                    $isConflict = true;
                }
                if ($slotEndTime > $batchStartTime && $slotEndTime <= $batchEndTime) {

                    $isConflict = true;
                }
                if ($slotStartTime <= $batchStartTime && $slotEndTime >= $batchEndTime) {

                    $isConflict = true;
                }

                if ($isConflict) {

                    $occupiedBatches[] = $schedule->batch->batch_name;
                } else {

                }
            }

            // If multiple batches, show combined
            $occupiedBatch = null;
            if (count($occupiedBatches) > 0) {
                $occupiedBatch = implode(', ', $occupiedBatches);

            } else {

            }

            $slots[] = [
                'time' => $slotKey,
                'start_time' => $slotStart->format('H:i'),
                'end_time' => $slotEnd->format('H:i'),
                'batch' => $occupiedBatch,
                'status' => $occupiedBatch ? 'full' : 'free'
            ];
        }



        return $slots;
    }
}
