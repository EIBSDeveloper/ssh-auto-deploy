<?php

namespace App\Http\Controllers\API\Training;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\Batch;
use App\Models\Course;
use App\Models\CourseModule;
use App\Models\Schedule;
use App\Models\Topic;
use App\Models\Subtopic;
use App\Models\Staff;
use App\Models\Student;
use Carbon\Carbon;
use Carbon\CarbonPeriod;

class BatchController extends Controller
{
    // List all batches

    public function listBatch(Request $request)
    {
        $user = $request->user();

        $query = Batch::with(['course', 'trainer', 'room'])
            ->withCount(['trainings as enrolled_count']) // Add enrollment count
            ->where('branch_id', $user->branch_id)
            ->where('status', '!=', 2);

        // SEARCH
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('batch_name', 'like', "%{$search}%")
                    ->orWhere('batch_code', 'like', "%{$search}%")
                    ->orWhereHas('course', function ($s) use ($search) {
                        $s->where('course_name', 'like', "%{$search}%");
                    });
            });
        }

        // Filter by status
        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        // Filter by course
        if ($request->filled('course_id')) {
            $query->where('course_id', $request->course_id);
        }

        $perPage = $request->per_page ?? 10;
        $batches = $query->latest()->paginate($perPage);

        return response()->json([
            'status' => 200,
            'message' => 'Batch list retrieved successfully',
            'data' => $batches
        ], 200);
    }

    // Add status update method
    public function updateBatchStatus(Request $request, $id)
    {
        $batch = Batch::find($id);

        if (!$batch) {
            return response()->json([
                'status' => false,
                'message' => 'Batch not found'
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'status' => 'required|in:0,1,2,3,active,inactive,completed,upcoming'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        // Map status string to numeric if needed
        $statusMap = [
            'inactive' => 0,
            'active' => 1,
            'completed' => 2,
            'upcoming' => 3,
        ];

        $status = $statusMap[$request->status] ?? $request->status;

        $batch->update(['status' => $status]);

        return response()->json([
            'status' => true,
            'message' => 'Batch status updated successfully',
            'data' => $batch->fresh()
        ]);
    }


    // Create new batch with schedule
    public function addBatch(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'batch_name' => 'required|string|min:3|max:255',
            'course_id' => 'required|exists:courses,id',
            'start_date' => 'required|date',
            'end_date' => 'required|date|after_or_equal:start_date',
            'start_time' => 'required',
            'end_time' => 'required',
            'mode' => 'required|in:online,offline,hybrid',
            'schedule' => 'required|in:weekdays,weekends',
            'capacity' => 'required|integer|min:1',
            'trainer_id' => 'required|exists:staffs,id',
            'room_id' => 'required',
            'description' => 'nullable|string'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            DB::beginTransaction();

            $user = $request->user();

            // Format dates and times
            $startDate = Carbon::parse($request->start_date)->format('Y-m-d');
            $endDate = Carbon::parse($request->end_date)->format('Y-m-d');
            $startTime = Carbon::parse($request->start_time)->format('H:i:s');
            $endTime = Carbon::parse($request->end_time)->format('H:i:s');

            // Generate batch code
            $batchCode = $this->generateBatchCode($request->course_id);

            // Create batch
            $batch = Batch::create([
                'branch_id' => $user->branch_id,
                'batch_name' => $request->batch_name,
                'batch_code' => $batchCode,
                'course_id' => $request->course_id,
                'batch_mode' => $request->mode,
                'schedule_days' => $request->schedule,
                'start_date' => $startDate,
                'end_date' => $endDate,
                'start_time' => $startTime,
                'end_time' => $endTime,
                'capacity' => $request->capacity,
                'trainer_id' => $request->trainer_id,
                'co_trainer' => $request->co_trainer ?? null,
                'support_staff' => $request->support_staff ?? null,
                'room_id' => $request->room_id ?? null,
                'description' => $request->description ?? '',
                'created_by' => $user->staff_id,
            ]);

            // Generate schedule based on course modules
            $this->generateSchedule($batch);

            DB::commit();

            return response()->json([
                'status' => true,
                'message' => 'Batch created successfully with schedule',
                'data' => $batch->load(['course', 'trainer', 'schedules'])
            ], 201);

        } catch (\Exception $e) {
            DB::rollback();
            return response()->json([
                'status' => false,
                'message' => 'Failed to create batch: ' . $e->getMessage()
            ], 500);
        }
    }

        // Update batch with schedule regeneration
    public function updateBatch(Request $request, $id)
    {
        $batch = Batch::find($id);

        if (!$batch) {
            return response()->json([
                'status' => false,
                'message' => 'Batch not found'
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'batch_name' => 'required|string|min:3|max:255',
            'course_id' => 'required|exists:courses,id',
            'start_date' => 'required|date',
            'end_date' => 'required|date|after_or_equal:start_date',
            'start_time' => 'required',
            'end_time' => 'required',
            'mode' => 'required|in:online,offline,hybrid',
            'schedule' => 'required|in:weekdays,weekends',
            'capacity' => 'required|integer|min:1',
            'trainer_id' => 'required|exists:staffs,id',
            'room_id' => 'required',
            'description' => 'nullable|string',
            'regenerate_schedule' => 'nullable|boolean'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            DB::beginTransaction();

            $user = $request->user();

            // Format dates and times
            $startDate = Carbon::parse($request->start_date)->format('Y-m-d');
            $endDate = Carbon::parse($request->end_date)->format('Y-m-d');
            $startTime = Carbon::parse($request->start_time)->format('H:i:s');
            $endTime = Carbon::parse($request->end_time)->format('H:i:s');

            // Determine what changed
            $courseChanged = $batch->course_id != $request->course_id;
            $timelineChanged = $batch->start_date != $startDate ||
                            $batch->end_date != $endDate;
            $scheduleTimeChanged = $batch->start_time != $startTime ||
                                $batch->end_time != $endTime;
            $scheduleDaysChanged = $batch->schedule_days != $request->schedule;
            $trainerChanged = $batch->trainer_id != $request->trainer_id;

            // Regeneration needed only if course/timeline/schedule structure changes
            $needsRegeneration = $request->regenerate_schedule ||
                $courseChanged ||
                $timelineChanged ||
                $scheduleTimeChanged ||
                $scheduleDaysChanged;

            // Update batch basic info
            $batch->update([
                'batch_name' => $request->batch_name,
                'course_id' => $request->course_id,
                'batch_mode' => $request->mode,
                'schedule_days' => $request->schedule,
                'start_date' => $startDate,
                'end_date' => $endDate,
                'start_time' => $startTime,
                'end_time' => $endTime,
                'capacity' => $request->capacity,
                'trainer_id' => $request->trainer_id,
                'co_trainer' => $request->co_trainer ?? null,
                'support_staff' => $request->support_staff ?? null,
                'room_id' => $request->room_id ?? null,
                'description' => $request->description ?? '',
                'updated_by' => $user->staff_id,
            ]);

            if ($needsRegeneration) {
                // Delete only non-completed schedules
                Schedule::where('batch_id', $batch->id)
                    ->where('status', '!=', 2) // Keep completed schedules
                    ->delete();

                // Generate new schedule
                $this->generateSchedule($batch);
            }
            // If only trainer changed, update trainer on future schedules
            elseif ($trainerChanged) {
                Schedule::where('batch_id', $batch->id)
                    ->where('status', '!=', 2) // Only non-completed
                    ->where('date', '>=', now()->format('Y-m-d')) // Only future schedules
                    ->update([
                        'staff_id' => $request->trainer_id
                    ]);
            }

            DB::commit();

            // Prepare appropriate success message
            $message = 'Batch updated successfully';
            $changes = [];

            if ($needsRegeneration) {
                $changes[] = 'schedule regenerated';
            } elseif ($trainerChanged) {
                $changes[] = 'trainer updated on future schedules';
            }

            if (!empty($changes)) {
                $message .= ' (' . implode(', ', $changes) . ')';
            }

            return response()->json([
                'status' => true,
                'message' => $message,
                'data' => $batch->load(['course', 'trainer', 'schedules'])
            ], 200);

        } catch (\Exception $e) {
            DB::rollback();
            return response()->json([
                'status' => false,
                'message' => 'Failed to update batch: ' . $e->getMessage()
            ], 500);
        }
    }

    // Get single batch details
    public function getBatchDetails($id)
    {
        $batch = Batch::with([
            'course:id,course_name,duration',
            'trainer:id,staff_name',
            'coTrainer:id,staff_name',
            'supportStaff:id,staff_name',
            'room:id,name',
            'schedules' => function($q) {
                $q->where('status', '!=', 3)->orderBy('date')->orderBy('start_time');
            }
        ])->find($id);

        if (!$batch) {
            return response()->json([
                'status' => false,
                'message' => 'Batch not found'
            ], 404);
        }

        return response()->json([
            'status' => true,
            'data' => $batch
        ]);
    }

    /**
     * Generate schedule for batch based on course modules
     * Key changes:
     * 1. No subtopics - only modules and topics
     * 2. Schedule uses batch start_time and end_time
     * 3. Modules split into multiple days if duration exceeds batch daily hours
     */
    private function generateSchedule($batch)
    {
        // Get course modules with topics ONLY (no subtopics)
        $modules = CourseModule::with(['topics'])
            ->where('course_id', $batch->course_id)
            ->where('status', 1)
            ->orderBy('order')
            ->get();

        if ($modules->isEmpty()) {
            throw new \Exception('No modules found for this course');
        }

        // Calculate batch daily available hours
        $batchStartTime = Carbon::parse($batch->start_time);
        $batchEndTime = Carbon::parse($batch->end_time);
        $batchDailyMinutes = $batchStartTime->diffInMinutes($batchEndTime);

        // Get available days based on schedule type
        $startDate = Carbon::parse($batch->start_date);
        $endDate = Carbon::parse($batch->end_date);
        $availableDates = $this->getAvailableDates($startDate, $endDate, $batch->schedule_days);

        $schedules = [];
        $currentDateIndex = 0;
        $currentDayMinutesUsed = 0;
        $currentDate = $availableDates[$currentDateIndex] ?? null;

        if (!$currentDate) {
            throw new \Exception('No available dates found for the selected schedule');
        }

        foreach ($modules as $module) {
            // Convert module duration to minutes
            $moduleDurationMinutes = $this->parseDurationToMinutes($module->duration);

            // Schedule the module (may be split across multiple days)
            $result = $this->scheduleContent(
                $moduleDurationMinutes,
                $currentDate,
                $currentDayMinutesUsed,
                $batchDailyMinutes,
                $availableDates,
                $currentDateIndex,
                $batch,
                $module,
                null
            );

            $schedules = array_merge($schedules, $result['schedules']);
            $currentDate = $result['currentDate'];
            $currentDayMinutesUsed = $result['currentDayMinutesUsed'];
            $currentDateIndex = $result['currentDateIndex'];

            // Schedule topics for this module
            foreach ($module->topics as $topic) {
                $topicDurationMinutes = $this->parseDurationToMinutes($topic->duration);

                $result = $this->scheduleContent(
                    $topicDurationMinutes,
                    $currentDate,
                    $currentDayMinutesUsed,
                    $batchDailyMinutes,
                    $availableDates,
                    $currentDateIndex,
                    $batch,
                    $module,
                    $topic
                );

                $schedules = array_merge($schedules, $result['schedules']);
                $currentDate = $result['currentDate'];
                $currentDayMinutesUsed = $result['currentDayMinutesUsed'];
                $currentDateIndex = $result['currentDateIndex'];
            }
        }

        // Insert all schedules into database
        foreach ($schedules as $schedule) {
            Schedule::create($schedule);
        }

        return true;
    }

    /**
     * Schedule content (module or topic) potentially split across multiple days
     */
    private function scheduleContent(
        $durationMinutes,
        $currentDate,
        $currentDayMinutesUsed,
        $batchDailyMinutes,
        $availableDates,
        $currentDateIndex,
        $batch,
        $module,
        $topic = null
    ) {
        $schedules = [];
        $remainingMinutes = $durationMinutes;
        $remainingDailyMinutes = $batchDailyMinutes - $currentDayMinutesUsed;

        while ($remainingMinutes > 0) {
            // If no more available dates
            if ($currentDateIndex >= count($availableDates)) {
                throw new \Exception('Insufficient dates to schedule all course content');
            }

            $currentDate = $availableDates[$currentDateIndex];

            // Calculate schedule times for current date
            $batchStartTime = Carbon::parse($batch->start_time);
            $scheduleStartTime = Carbon::parse($currentDate->format('Y-m-d') . ' ' . $batch->start_time)
                ->addMinutes($currentDayMinutesUsed);

            if ($remainingMinutes <= $remainingDailyMinutes) {
                // Content fits in remaining daily time
                $scheduleEndTime = $scheduleStartTime->copy()->addMinutes($remainingMinutes);

                $schedules[] = [
                    'branch_id' => $batch->branch_id,
                    'batch_id' => $batch->id,
                    'staff_id' => $batch->trainer_id,
                    'course_id' => $batch->course_id,
                    'module_id' => $module->id,
                    'topic_id' => $topic?->id,
                    'date' => $currentDate->format('Y-m-d'),
                    'start_time' => $scheduleStartTime->format('H:i:s'),
                    'end_time' => $scheduleEndTime->format('H:i:s'),
                    'duration' => $remainingMinutes,
                    'status' => 1,
                    'created_by' => $batch->created_by,
                ];

                $currentDayMinutesUsed += $remainingMinutes;
                $remainingMinutes = 0;

                // If day is full, move to next day
                if ($currentDayMinutesUsed >= $batchDailyMinutes) {
                    $currentDateIndex++;
                    $currentDayMinutesUsed = 0;
                }
            } else {
                // Content doesn't fit - fill remaining day and continue tomorrow
                $scheduleEndTime = Carbon::parse($currentDate->format('Y-m-d') . ' ' . $batch->end_time);

                $schedules[] = [
                    'branch_id' => $batch->branch_id,
                    'batch_id' => $batch->id,
                    'staff_id' => $batch->trainer_id,
                    'course_id' => $batch->course_id,
                    'module_id' => $module->id,
                    'topic_id' => $topic?->id,
                    'date' => $currentDate->format('Y-m-d'),
                    'start_time' => $scheduleStartTime->format('H:i:s'),
                    'end_time' => $scheduleEndTime->format('H:i:s'),
                    'duration' => $remainingDailyMinutes,
                    'status' => 1,
                    'created_by' => $batch->created_by,
                ];

                $remainingMinutes -= $remainingDailyMinutes;
                $currentDateIndex++;
                $currentDayMinutesUsed = 0;
                $remainingDailyMinutes = $batchDailyMinutes;
            }

            // Recalculate remaining daily minutes for next iteration
            if ($remainingMinutes > 0) {
                $remainingDailyMinutes = $batchDailyMinutes;
            }
        }

        return [
            'schedules' => $schedules,
            'currentDate' => $availableDates[$currentDateIndex] ?? $currentDate,
            'currentDayMinutesUsed' => $currentDayMinutesUsed,
            'currentDateIndex' => $currentDateIndex
        ];
    }

    /**
     * Get available dates based on schedule type
     */
    private function getAvailableDates($startDate, $endDate, $scheduleType)
    {
        $dates = [];
        $period = CarbonPeriod::create($startDate, $endDate);

        foreach ($period as $date) {
            $dayOfWeek = $date->dayOfWeek;

            if ($scheduleType === 'weekdays') {
                // Monday to Friday (1-5)
                if ($dayOfWeek >= 1 && $dayOfWeek <= 5) {
                    $dates[] = $date->copy();
                }
            } elseif ($scheduleType === 'weekends') {
                // Saturday and Sunday (6, 0)
                if ($dayOfWeek == 6 || $dayOfWeek == 0) {
                    $dates[] = $date->copy();
                }
            }
        }

        return $dates;
    }

    /**
     * Parse duration string to minutes
     * Examples: "2 hrs", "1.5 hours", "90 mins", "1 hour 30 mins"
     */
    private function parseDurationToMinutes($duration)
    {
        if (empty($duration)) return 0;

        $duration = strtolower(trim($duration));
        $totalMinutes = 0;

        // Match hours
        if (preg_match('/(\d+\.?\d*)\s*(?:hrs?|hours?|h)/', $duration, $matches)) {
            $totalMinutes += floatval($matches[1]) * 60;
        }

        // Match minutes
        if (preg_match('/(\d+)\s*(?:mins?|minutes?|m)/', $duration, $matches)) {
            $totalMinutes += intval($matches[1]);
        }

        // If no time unit found, try to parse as number (assume hours if > 0)
        if ($totalMinutes === 0 && is_numeric($duration)) {
            $totalMinutes = floatval($duration) * 60;
        }

        return (int) round($totalMinutes);
    }


    /**
     * Generate batch code
     */
    private function generateBatchCode($courseId)
    {
        $course = Course::find($courseId);
        $prefix = strtoupper(substr(preg_replace('/[^a-zA-Z]/', '', $course->course_name), 0, 3));
        $year = date('Y');
        $month = date('m');

        $lastBatch = Batch::whereYear('created_at', $year)
            ->whereMonth('created_at', $month)
            ->orderBy('id', 'desc')
            ->first();

        if ($lastBatch) {
            $lastNumber = intval(substr($lastBatch->batch_code, -4));
            $newNumber = str_pad($lastNumber + 1, 4, '0', STR_PAD_LEFT);
        } else {
            $newNumber = '0001';
        }

        return "{$prefix}-{$year}{$month}-{$newNumber}";
    }

     public function checkAvailability(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'staff_id' => 'required|array',
            'staff_id.*' => 'integer|exists:staff,id',
            'start_date' => 'required|date',
            'end_date' => 'required|date',
            'start_time' => 'required',
            'end_time' => 'required',
            'exclude_batch_id' => 'nullable|integer|exists:batches,id'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $conflicts = [];
            $excludeBatchId = $request->exclude_batch_id;

            // Parse request times
            $newStartTime = Carbon::parse($request->start_time)->format('H:i:s');
            $newEndTime = Carbon::parse($request->end_time)->format('H:i:s');

            foreach ($request->staff_id as $staffId) {
                // Build query to find conflicting schedules
                $query = Schedule::where('staff_id', $staffId)
                    ->where('status', '!=', 3) // Not cancelled
                    ->whereBetween('date', [$request->start_date, $request->end_date]);

                // ✅ KEY FIX: Exclude current batch's own schedules
                if ($excludeBatchId) {
                    $query->where('batch_id', '!=', $excludeBatchId);
                }

                $conflictingSchedules = $query->with(['batch:id,batch_name'])
                    ->get();

                foreach ($conflictingSchedules as $schedule) {
                    // Check time overlap
                    $existingStartTime = Carbon::parse($schedule->start_time)->format('H:i:s');
                    $existingEndTime = Carbon::parse($schedule->end_time)->format('H:i:s');

                    // Time overlap condition
                    if ($newStartTime < $existingEndTime && $newEndTime > $existingStartTime) {
                        $staff = Staff::find($staffId);

                        $conflicts[] = [
                            'staff_id' => $staffId,
                            'staff_name' => $staff->staff_name,
                            'conflicting_batch' => $schedule->batch->batch_name ?? 'Unknown',
                            'conflicting_batch_id' => $schedule->batch_id,
                            'conflicting_dates' => $schedule->date->format('Y-m-d'),
                            'conflicting_time' => $schedule->start_time . ' - ' . $schedule->end_time
                        ];

                        // Break after finding one conflict per staff
                        break;
                    }
                }
            }

            return response()->json([
                'status' => 200,
                'available' => count($conflicts) === 0,
                'conflicts' => $conflicts,
                'message' => count($conflicts) === 0
                    ? 'All staff are available'
                    : 'Found ' . count($conflicts) . ' scheduling conflict(s)'
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to check availability: ' . $e->getMessage()
            ], 500);
        }
    }

    // Get batch progress
    private function getBatchProgress($batch, $schedules)
    {
        $today = Carbon::today();
        $completedSessions = $schedules->flatten()
            ->where('date', '<', $today)
            ->count();
        $totalSessions = $schedules->flatten()->count();

        if ($totalSessions == 0) return 0;

        return round(($completedSessions / $totalSessions) * 100);
    }

    // Update schedule status
    public function updateScheduleStatus(Request $request, $scheduleId)
    {
        $validator = Validator::make($request->all(), [
            'status' => 'required|in:0,1,2,3'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        $schedule = Schedule::findOrFail($scheduleId);
        $schedule->update([
            'status' => $request->status,
            'updated_by' => $request->user()->staff_id
        ]);

        return response()->json([
            'status' => 200,
            'message' => 'Schedule status updated successfully',
            'data' => $schedule
        ], 200);
    }

     public function listByCourse(Request $request, $courseId)
    {
        $user = $request->user();
        $batches = Batch::where('course_id', $courseId)->where('branch_id', $user->branch_id)->select('batch_name','id')
            ->orderBy('id', 'desc')
            ->get();

        return response()->json([
            'status' => true,
            'data' => $batches
        ]);
    }


    public function getBatch(Request $request, $id)
    {
        $user = $request->user();
        $batch = Batch::with(['course', 'room'])->where('branch_id', $user->branch_id)->find($id);

        if (!$batch) {
            return response()->json([
                'status' => false,
                'message' => 'Batch not found'
            ], 404);
        }

        return response()->json([
            'status' => 200,
            'data' => $batch
        ]);
    }

    public function getBatchStudents($id)
    {
        $students = Student::whereHas('trainings', function ($q) use ($id) {
            $q->where('batch_id', $id);
        })
        ->whereNotIn('status', [1,2])
        ->get();

        return response()->json([
            'status' => 200,
            'data' => $students
        ]);
    }

    public function getBatchSchedule($id)
    {
        // $schedule = Schedule::with(['module', 'topic', 'subtopic'])
        $schedule = Schedule::with(['module'])
            ->where('batch_id', $id)
            ->orderBy('date', 'asc')
            ->get();

        return response()->json([
            'status' => 200,
            'data' => $schedule
        ]);
    }

    public function getBatchStaff(Request $request, $id)
    {
         $user = $request->user();
        $batch = Batch::with(['trainer', 'coTrainer', 'supportStaff'])->where('status', 0)->where('branch_id', $user->branch_id)->find($id);

        $staff = [];

        if ($batch->trainer) {
            $staff[] = [
                'id' => $batch->trainer->id,
                'staff_name' => $batch->trainer->staff_name,
                'role' => 'Trainer',
                'staff_mobile' => $batch->trainer->staff_mobile,
                'staff_email' => $batch->trainer->staff_email,
                'status' => 'Active'
            ];
        }

        if ($batch->coTrainer) {
            $staff[] = [
                'id' => $batch->coTrainer->id,
                'staff_name' => $batch->coTrainer->staff_name,
                'role' => 'Co-Trainer',
                'staff_mobile' => $batch->coTrainer->staff_mobile,
                'staff_email' => $batch->coTrainer->staff_email,
                'status' => 'Active'
            ];
        }

        if ($batch->supportStaff) {
            $staff[] = [
                'id' => $batch->supportStaff->id,
                'staff_name' => $batch->supportStaff->staff_name,
                'role' => 'Support Staff',
                'staff_mobile' => $batch->supportStaff->staff_mobile,
                'staff_email' => $batch->supportStaff->staff_email,
                'status' => 'Active'
            ];
        }

        return response()->json([
            'status' => 200,
            'data' => $staff
        ]);
    }


     public function updateKPITarget(Request $request, $id)
    {
        $validator = Validator::make($request->all(), [
            'kpi_target_month' => 'required|integer|min:1|max:12',
            'kpi_target_month_end' => 'required|date',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $batch = Batch::find($id);

            if (!$batch) {
                return response()->json([
                    'status' => false,
                    'message' => 'Batch not found'
                ], 404);
            }

            $batch->update([
                'kpi_target_month' => $request->kpi_target_month,
                'kpi_target_month_end' => $request->kpi_target_month_end,
            ]);

            return response()->json([
                'status' => true,
                'message' => 'KPI Target updated successfully',
                'data' => $batch
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to update KPI target',
                'error' => $e->getMessage()
            ], 500);
        }
    }

/**
     * Pause a batch - This will pause all remaining schedules
     */
    public function pauseBatch(Request $request, $id)
    {
        try {
            $batch = Batch::findOrFail($id);
 
            // Check if batch is already paused
            if ($batch->is_pause == 1) {
                return response()->json([
                    'status' => false,
                    'message' => 'Batch is already paused'
                ], 422);
            }
 
            // Get only future schedules that are active (status = 1)
            $futureSchedules = Schedule::where('batch_id', $id)
                // ->where('date', '>=', Carbon::today())
                ->where('status', 1)
                ->get();
 
            // Update batch is_pause to true
            DB::beginTransaction();
 
            $batch->is_pause = 1;
            $batch->save();
 
            // Pause all future schedules (status = 0)
            foreach ($futureSchedules as $schedule) {
                $schedule->status = 0;
                $schedule->save();
            }
 
            DB::commit();
 
            // Get pause count for response
            $pausedCount = $futureSchedules->count();
 
            return response()->json([
                'status' => true,
                'message' => "Batch paused successfully. {$pausedCount} schedules have been paused.",
                'data' => [
                    'batch' => $batch,
                    'paused_schedules_count' => $pausedCount,
                    'paused_schedules' => $futureSchedules
                ]
            ], 200);
 
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'status' => false,
                'message' => 'Failed to pause batch: ' . $e->getMessage()
            ], 500);
        }
    }
 
    /**
     * Get paused schedules for a batch (for reschedule/play)
     */
    public function getPausedSchedules(Request $request, $id)
    {
        try {
            $batch = Batch::findOrFail($id);
 
            // Get all paused schedules for this batch
            $pausedSchedules = Schedule::where('batch_id', $id)
                ->where('status', 0)
                ->with(['course', 'module', 'staff'])
                ->orderBy('date', 'asc')
                ->get();
 
            return response()->json([
                'status' => true,
                'data' => $pausedSchedules,
                'batch' => $batch
            ], 200);
 
        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to fetch paused schedules: ' . $e->getMessage()
            ], 500);
        }
    }
 
    /**
     * Play/Resume a batch - Reschedule paused schedules
     */
    public function playBatch(Request $request, $id)
    {
        try {
            $batch = Batch::findOrFail($id);
 
            // Validate request
            $request->validate([
                'schedules' => 'required|array',
                'schedules.*.id' => 'required|exists:schedules,id',
                'schedules.*.date' => 'required|date|after_or_equal:today',
                'schedules.*.start_time' => 'nullable',
                'schedules.*.end_time' => 'nullable',
            ]);
 
            // Check if batch is paused
            if ($batch->is_pause != 1) {
                return response()->json([
                    'status' => false,
                    'message' => 'Batch is not paused'
                ], 422);
            }
 
            DB::beginTransaction();
 
            // Update each schedule
            $updatedCount = 0;
            foreach ($request->schedules as $scheduleData) {
                $schedule = Schedule::find($scheduleData['id']);
 
                // Ensure schedule belongs to this batch and is paused
                if ($schedule->batch_id == $id && $schedule->status == 0) {
                    $schedule->date = $scheduleData['date'];
 
                    if (isset($scheduleData['start_time'])) {
                        $schedule->start_time = $scheduleData['start_time'];
                    }
                    if (isset($scheduleData['end_time'])) {
                        $schedule->end_time = $scheduleData['end_time'];
                    }
 
                    $schedule->status = 1; // Active again
                    $schedule->save();
                    $updatedCount++;
                }
            }
 
            // Update batch is_pause to false
            $batch->is_pause = 0;
            $batch->save();
 
            DB::commit();
 
            return response()->json([
                'status' => true,
                'message' => "Batch resumed successfully. {$updatedCount} schedules have been rescheduled.",
                'data' => [
                    'batch' => $batch,
                    'rescheduled_count' => $updatedCount
                ]
            ], 200);
 
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'status' => false,
                'message' => 'Failed to resume batch: ' . $e->getMessage()
            ], 500);
        }
    }



}

