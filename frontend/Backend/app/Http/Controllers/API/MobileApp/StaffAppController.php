<?php

namespace App\Http\Controllers\API\MobileApp;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cookie;
use Illuminate\Support\Facades\Hash;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use App\Models\Staff;
use App\Models\Course;
use App\Models\Training;
use App\Models\Ticket;
use App\Models\Batch;
use App\Models\Transaction;
use App\Models\CallLog;
use App\Models\ContactType;
use App\Models\Student;
use App\Models\Branch;
use App\Models\User;
use App\Models\Lead;
use App\Models\LeadSource;
use App\Models\StaffCheckInOut;
use App\Models\Reminder;
use App\Models\Schedule;
use App\Models\Subtopic;
use App\Models\StudentFeedback;
use App\Models\Task;
use App\Models\OnboardTask;
use App\Models\Topic;
use App\Models\Asset;
use App\Models\ExtendedBatch;
use App\Models\CourseModule;
use App\Models\Notifications;
use App\Models\StudentAttendance;
use App\Models\StaffAttendance;
use App\Models\StudentAssignment;
use App\Traits\LogsLeadHistory;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use App\Traits\NotifiableTrait;
use App\Models\TaskDocument;


class StaffAppController extends Controller
{

    use LogsLeadHistory;
    use NotifiableTrait;

    public function staffLogin(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'user_name' => 'required',
            'password' => 'required|min:4',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'message' => 'Validation error',
                'errors' => $validator->errors()
            ], 422);
        }

        $staff = User::with([
            'staff:id,staff_name,staff_email,staff_pic,status,department_id',
            'staff.departments:id,name'
        ])
        ->whereRaw('BINARY name = ?', [$request->user_name])
        // ->where('branch_id', $request->branch_id)
        ->first();

        if (!$staff) {
            return response()->json([
                'status' => 401,
                'message' => 'Invalid credentials'
            ], 401);
        }

        if ($staff->status != 0) {
            return response()->json([
                'status' => 403,
                'message' => 'Account inactive. Contact admin.'
            ], 403);
        }

        if (!Hash::check($request->password, $staff->password)) {
            return response()->json([
                'status' => 401,
                'message' => 'Invalid credentials'
            ], 401);
        }
        $today = Carbon::today()->toDateString();

        $attendance = StaffAttendance::where('staff_id', $staff->id)
            ->where('date', $today)
            ->whereNotNull('logout_at') //  correct
            ->first();

        // logic
        $checkIn = $attendance ? 2 : 1;
        // create token
        $token = $staff->createToken('staff_token')->plainTextToken;

        return response()->json([
            'status' => 200,
            'message' => 'Login successful',

            'data' => [
                'staff' => [
                    'name' => $staff->staff->staff_name,
                    'staff_id' => $staff->staff->id,
                    'department_id' => $staff->staff->department_id,
                    'department_name' => $staff->staff->departments->name,
                ],
                'check_in' => $checkIn,
                'token' => $token
            ]

        ], 200);
    }
    public function termUpdate(Request $request)
    {
        $student = $request->user();

        // Validate input
        $request->validate([
        'hr_policy' => 'required|boolean'
        ]);

        $student->update([
        'hr_policy' => $request->hr_policy ? 1 : 0,
        ]);

        return response()->json([
        'status'  => 200,
        'message' => 'Staff hr policy confirmed.',
        'data'    => [
                'hr_policy' => (bool) $student->hr_policy
            ]
        ], 200);
    }

    public function profile(Request $request)
    {
        $user = $request->user();

        $staff = Staff::where('id', $user->staff_id)->with('branch')->first();

        if (!$staff) {
            return response()->json([
                'status' => 401,
                'message' => 'Staff Not found'
            ], 401);
        }
         $today = Carbon::today()->toDateString();
        // Check if checked in today (has check-in but no check-out)
        $activeCheckIn = StaffCheckInOut::where('staff_id', $staff->id)
            ->where('date', $today)
            ->whereNull('check_out_time')
            ->first();

        // Check if completed checkout (has both check-in and check-out)
        $completedCheckOut = StaffCheckInOut::where('staff_id', $staff->id)
            ->where('date', $today)
            ->whereNotNull('check_in_time')
            ->whereNotNull('check_out_time')
            ->first();

        // Determine status
        if ($activeCheckIn) {
            $status = 1; // Checked IN (not checked out yet)
            $statusText = 'Checked In';
            $checkInTime = $activeCheckIn->check_in_time;
        } elseif ($completedCheckOut) {
            $status = 2; // Checked OUT (completed for the day)
            $statusText = 'Checked Out';
            $checkInTime = $completedCheckOut->check_in_time;
            $checkOutTime = $completedCheckOut->check_out_time;
        } else {
            $status = 0; // Not checked in yet
            $statusText = 'Not Checked In';
            
        }
        
        // Check if staff has at least one overdue task
        $disableTask = Task::where('assigned_staff_id', $staff->id)
            ->whereDate('due_date', '<', $today)
            ->whereNotIn('status', [
                Task::STATUS_COMPLETED,
                Task::STATUS_VERIFIED,
            ])
            ->exists();
            
        return response()->json([
            'status' => 200,
            'message' => 'Profile Details successful',
            'data' => [
                'staff' => [
                    'id' => $staff->id,
                    'name' => $staff->staff_name,
                    'email' => $staff->staff_email,
                    'mobile' => $staff->staff_mobile,
                    'badge_id' => $staff->badge_id,
                    'doj' => $staff->doj,
                    'address' => $staff->address,
                    'salary' => $staff->salary,
                    'image' => $staff->profile_image_url,
                    'latitude' => $staff->branch->latitude,
                    'longitude' => $staff->branch->longitude,
                    'instagram_url' => $staff->branch->instagram_url,
                    'facebook_url' => $staff->branch->facebook_url,
                    'x_url' => $staff->branch->x_url,
                    'youtube_url' => $staff->branch->youtube_url,

                    //  avoid null (fallback values)
                    'rating' => $staff->rating ?? 0,
                    'documents' => $staff->documents ?? [],


                ],
                'check_in' => $status,
                'disable' => $disableTask,
            ]
        ], 200);
    }

    public function profileUpdate(Request $req)
    {
        try {
            $user = $req->user();

            $req->validate([
                'image' => 'nullable|string',
            ]);

            if (!$req->filled('image')) {
                return response()->json([
                    'success' => true,
                    'message' => 'No image provided',
                ], 200);
            }

            $imagePath = $this->saveBase64Image($req->image);

            // Find the staff record
            $staff = Staff::find($user->staff_id);

            if (!$staff) {
                return response()->json([
                    'success' => false,
                    'message' => 'Staff not found',
                ], 404);
            }

            // Update staff table
            $staff->update([
                'staff_pic' => $imagePath,
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Profile image updated successfully',
                'data' => [
                    'id' => $staff->id,
                    'profile_image' => asset('storage/' . $imagePath),
                ],
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to update profile image',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    private function saveBase64Image(string $base64): string
    {
        // Remove spaces
        $base64 = preg_replace('/\s+/', '', $base64);

        // Extract extension
        if (preg_match('/^data:image\/(\w+);base64,(.*)$/', $base64, $matches)) {
            $extension = strtolower($matches[1]);
            $base64Data = $matches[2];
        } else {
            throw new \Exception('Invalid image data');
        }

        $extension = $extension == 'jpeg' ? 'jpg' : $extension;

        // Decode image
        $imageData = base64_decode($base64Data);

        if ($imageData === false) {
            throw new \Exception('Invalid base64 image');
        }

        // Generate random filename like Laravel
        $fileName = Str::random(40) . '.' . $extension;

        $filePath = 'staff_images/' . $fileName;

        Storage::disk('public')->put($filePath, $imageData);

        return $filePath;
    }

    public function logout(Request $request)
    {

        // revoke token
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'status' => 200,
            'message' => 'Logout successful'
        ], 200);
    }

    public function staffCheckIn(Request $request)
    {
        $staff = auth()->user();
        $today = Carbon::today()->toDateString();
        $now   = Carbon::now();

        // Validate IP and device info if needed
        $ipAddress = $request->ip();
        $deviceInfo = $request->header('User-Agent');

        // Check if already checked in today (without check-out)
        $existingCheckIn = StaffCheckInOut::where('staff_id', $staff->staff_id)
            ->where('date', $today)
            ->whereNull('check_out_time')
            ->first();

        if ($existingCheckIn) {
            return response()->json([
                'status' => 400,
                'message' => 'You have already checked in today without checking out'
            ], 400);
        }

        // Create check-in record in history table
        $checkInRecord = StaffCheckInOut::create([
            'branch_id' => $staff->branch_id,
            'staff_id' => $staff->staff_id,
            'date' => $today,
            'check_in_time' => $now,
            'check_in_type' => $request->check_in_type ?? 'manual',
            'check_in_notes' => $request->notes ?? null,
            'ip_address' => $ipAddress,
            'device_info' => $deviceInfo,
            'created_by' => $staff->staff_id,
        ]);

        // Update or create main attendance record
        $attendance = StaffAttendance::where('staff_id', $staff->staff_id)
            ->where('date', $today)
            ->first();

        if (!$attendance) {
            // First login of the day → INSERT
            StaffAttendance::create([
                'branch_id' => $staff->branch_id,
                'staff_id' => $staff->staff_id,
                'date' => $today,
                'attendance' => 'PRESENT',
                'login_at' => $now,
                'created_by' => $staff->staff_id,
            ]);
        } else {
            // Already exists → update login if empty
            if (!$attendance->login_at) {
                $attendance->update([
                    'login_at' => $now,
                    'updated_by' => $staff->staff_id
                ]);
            }
        }

        return response()->json([
            'status' => 200,
            'message' => 'Check-in successful',
        ], 200);
    }

    public function staffCheckOut(Request $request)
    {
        $staff = auth()->user();
        $today = Carbon::today()->toDateString();
        $now   = Carbon::now();

        $ipAddress = $request->ip();
        $deviceInfo = $request->header('User-Agent');

        // Find today's check-in record without check-out
        $checkInRecord = StaffCheckInOut::where('staff_id', $staff->staff_id)
            ->where('date', $today)
            ->whereNull('check_out_time')
            ->first();

        if (!$checkInRecord) {
            return response()->json([
                'status' => 400,
                'message' => 'No active check-in found for today'
            ], 400);
        }

        // Update check-out in history table
        $checkInRecord->update([
            'check_out_time' => $now,
            'check_out_type' => $request->check_out_type ?? 'manual',
            'check_out_notes' => $request->notes ?? null,
            'ip_address' => $ipAddress,
            'device_info' => $deviceInfo,
            'updated_by' => $staff->staff_id,
        ]);

        // Update main attendance record
        $attendance = StaffAttendance::where('staff_id', $staff->staff_id)
            ->where('date', $today)
            ->first();

        if ($attendance && !$attendance->logout_at) {
            // Calculate total working hours
            $loginTime = Carbon::parse($attendance->login_at);
            $workingHours = $loginTime->diffInHours($now);

            $attendance->update([
                'logout_at' => $now,
                'working_hours' => $workingHours,
                'updated_by' => $staff->staff_id
            ]);
        }

        return response()->json([
            'status' => 200,
            'message' => 'Check-out successful',
        ], 200);
    }

    // call logs functions automatic

     public function addCallLogLead(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'call_number' => 'required',
            'call_type' => 'required',
            'call_duration' => 'nullable',
            'call_end_date' => 'required|date',
            'country_code' => 'required',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            DB::beginTransaction();

            $user = $request->user();

            $countryCodes = [
                'IN' => '+91',   // India
                'US' => '+1',    // United States
                'CA' => '+1',    // Canada
                'GB' => '+44',   // United Kingdom
                'AU' => '+61',   // Australia
                'NZ' => '+64',   // New Zealand
                'AE' => '+971',  // United Arab Emirates
                'SA' => '+966',  // Saudi Arabia
                'QA' => '+974',  // Qatar
                'KW' => '+965',  // Kuwait
                'OM' => '+968',  // Oman
                'BH' => '+973',  // Bahrain
                'SG' => '+65',   // Singapore
                'MY' => '+60',   // Malaysia
                'ID' => '+62',   // Indonesia
                'PH' => '+63',   // Philippines
                'TH' => '+66',   // Thailand
                'VN' => '+84',   // Vietnam
                'CN' => '+86',   // China
                'JP' => '+81',   // Japan
                'KR' => '+82',   // South Korea
                'PK' => '+92',   // Pakistan
                'BD' => '+880',  // Bangladesh
                'LK' => '+94',   // Sri Lanka
                'NP' => '+977',  // Nepal
                'DE' => '+49',   // Germany
                'FR' => '+33',   // France
                'IT' => '+39',   // Italy
                'ES' => '+34',   // Spain
                'NL' => '+31',   // Netherlands
                'BE' => '+32',   // Belgium
                'CH' => '+41',   // Switzerland
                'SE' => '+46',   // Sweden
                'NO' => '+47',   // Norway
                'FI' => '+358',  // Finland
                'RU' => '+7',    // Russia
                'BR' => '+55',   // Brazil
                'MX' => '+52',   // Mexico
                'ZA' => '+27',   // South Africa
                'NG' => '+234',  // Nigeria
                'EG' => '+20',   // Egypt
                'TR' => '+90',   // Turkey
            ];

            $dialCode = $countryCodes[$request->country_code] ?? $request->country_code;
            // Check duplicate
            $existingLead = Lead::where('lead_mobile', $request->call_number)->first();

            if ($existingLead) {
                $lead = $existingLead; //  use existing lead
            } else {
                $lead = Lead::create([
                    'lead_mobile' => $request->call_number,
                    'branch_id' => $user->branch_id ?? 0,
                    'created_by' => $user->staff_id ?? 0,
                    'assign_to' => $user->staff_id ?? 0,
                    'status' => 7,
                ]);
            }

            $durationInSeconds = $request->call_duration
                ? (int) filter_var($request->call_duration, FILTER_SANITIZE_NUMBER_INT)
                : 0;

            $startTime = Carbon::parse($request->call_end_date);
            $endTime = $startTime->copy()->addSeconds($durationInSeconds);

            $log = CallLog::create([
                'branch_id' => $user->branch_id,
                'staff_id' => $user->staff_id,
                'lead_id' => $lead->id,
                'call_number' => $request->call_number,
                'country_code' => $dialCode,
                'call_type' => $request->call_type,
                'call_duration' => $durationInSeconds,
                'call_startdate' => $startTime->format('Y-m-d'),
                'call_starttime' => $startTime->format('H:i:s'),
                'call_enddate' => $endTime->format('Y-m-d'),
                'call_endtime' => $endTime->format('H:i:s'),
            ]);

            DB::commit();

            return response()->json([
                'status' => 200,
                'message' => 'Call log created successfully',
                'data' => $log
            ], 200);

        } catch (\Exception $e) {

            DB::rollBack();

            return response()->json([
                'status' => false,
                'message' => 'Failed to create lead',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function listCallLogLead(Request $request)
    {
        $user = $request->user();

        // Base query for dashboard (no call_type filter)
        $dashboardQuery = CallLog::with([
            'leads:id,lead_name,lead_mobile',
        ])
        ->where('branch_id', $user->branch_id)
        ->where('staff_id', $user->staff_id)
         ->whereNotIn('status', [2]);

        // Get dashboard statistics from base query (unfiltered by call_type)
        $dashboardStats = $this->getDashboardStats(clone $dashboardQuery);

        // Query for list with filters
        $listQuery = CallLog::with([
            'leads:id,lead_name,lead_mobile',
        ])
        ->where('branch_id', $user->branch_id)
        ->where('staff_id', $user->staff_id)
        ->where('status', '!=', 2);

        // Apply call_type filter ONLY to the list, not to dashboard
        if ($request->filled('call_type') && $request->call_type !== 'all') {
            $callType = $request->call_type;

            // Validate call type to only allow valid values
            $validCallTypes = ['outgoing', 'incoming', 'missed', 'rejected', 'not_answered'];
            if (in_array($callType, $validCallTypes)) {
                $listQuery->where('call_type', $callType);
            }
        }

        // Apply search filter to list only (optional)
        if ($request->filled('search')) {
            $search = $request->search;
            $listQuery->where(function ($q) use ($search) {
                $q->where('lead_name', 'like', "%{$search}%")
                ->orWhere('lead_mobile', 'like', "%{$search}%")
                ->orWhere('call_number', 'like', "%{$search}%");
            });
        }

        // PAGINATION for list
        $perPage = $request->per_page ?? 10;

        $callLogs = $listQuery
            ->select(
                'id',
                'staff_id',
                'lead_id',
                'country_code',
                'call_number',
                'call_enddate',
                'call_duration',
                'call_type',
                'status',
                'branch_id',
            )
            ->latest()
            ->paginate($perPage);

        // Transform the data
        $transformedLeads = $callLogs->map(function ($callLog) {
            return [
                'id' => $callLog->id,
                'lead_name' => $callLog->leads->lead_name ?? $callLog->lead_name ?? "Unknown",
                'lead_mobile' => $callLog->leads->lead_mobile ?? $callLog->lead_mobile ?? $callLog->call_number ?? "Unknown",
                'call_date' => $callLog->call_enddate ? date('d-M-Y', strtotime($callLog->call_enddate)) : "Unknown",
                'call_duration' => $this->formatDuration($callLog->call_duration),
                'call_type' => $callLog->call_type ?? "Unknown",
                'status' => $callLog->status,
                'call_number' => $callLog->call_number,
            ];
        });

        return response()->json([
            'status' => 200,
            'message' => 'Call Log list fetched successfully',
            'data' => [
                'current_page' => $callLogs->currentPage(),
                'last_page' => $callLogs->lastPage(),
                'per_page' => $callLogs->perPage(),
                'total' => $callLogs->total(),
                'next_page' => $callLogs->nextPageUrl(),
                'prev_page' => $callLogs->previousPageUrl(),
                'leads' => $transformedLeads,
                'dashboard' => $dashboardStats, // This shows ALL data, not filtered
            ]
        ], 200);
    }

    private function getDashboardStats($query)
    {
        $stats = (clone $query)->selectRaw("
            COUNT(*) as total_calls,
            SUM(CASE WHEN call_type = 'outgoing' THEN 1 ELSE 0 END) as total_outgoing,
            SUM(CASE WHEN call_type = 'incoming' THEN 1 ELSE 0 END) as total_incoming,
            SUM(CASE WHEN call_type = 'missed' THEN 1 ELSE 0 END) as total_missed,
            SUM(CASE WHEN call_type = 'rejected' THEN 1 ELSE 0 END) as total_rejected,
            SUM(CASE WHEN call_type = 'not_answered' THEN 1 ELSE 0 END) as total_not_answered
        ")->first();

        return [
            'total' => (int)($stats->total_calls ?? 0),
            'outgoing' => (int)($stats->total_outgoing ?? 0),
            'incoming' => (int)($stats->total_incoming ?? 0),
            'missed' => (int)($stats->total_missed ?? 0),
            'rejected' => (int)($stats->total_rejected ?? 0),
            'not_answered' => (int)($stats->total_not_answered ?? 0)
        ];
    }

    private function formatDuration($seconds)
    {
        if (!$seconds) return "0 sec";

        $minutes = floor($seconds / 60);
        $remainingSeconds = $seconds % 60;

        $parts = [];
        if ($minutes > 0) {
            $parts[] = $minutes . " min" . ($minutes > 1 ? "s" : "");
        }
        if ($remainingSeconds > 0) {
            $parts[] = $remainingSeconds . " sec" . ($remainingSeconds > 1 ? "s" : "");
        }

        return implode(" ", $parts);
    }

    // leads functions
    public function listLead(Request $request)
    {
        $user = $request->user();

        $query = Lead::with([
            'leadSource:id,name',
        ])
        ->where('branch_id', $user->branch_id)
        ->where(function ($q) use ($user) {
            $q->where('assign_to', $user->staff_id)
            ->orWhere('created_by', $user->staff_id);
        })
        ->whereNotIn('status', [2, 7]);  // Exclude deleted status (2)

        // SEARCH
        if ($request->filled('search')) {
            $search = $request->search;

            $query->where(function ($q) use ($search) {
                $q->where('lead_name', 'like', "%{$search}%")
                ->orWhere('lead_mobile', 'like', "%{$search}%")
                ->orWhereHas('leadSource', function ($s) use ($search) {
                    $s->where('name', 'like', "%{$search}%");
                });
            });
        }

        // Apply status filter - shows all data if no filter or 'all' is specified
        if ($request->filled('status') && $request->status !== 'all') {
            $status = $request->status;

            // Validate status to only allow valid values
            $validStatuses = [0, 1, 3, 4,5,6,8,9]; // 0-New, 1-Contacted, 3-Qualified, 4-Lost , ""-All
            if (in_array($status, $validStatuses)) {
                $query->where('status', $status);
            }
        }
        // If status is 'all' or not provided, show all data except deleted (status 2)



        // PAGINATION
        $perPage = $request->per_page ?? 10;

        $leads = $query
            ->select(
                'id',
                'lead_name',
                'lead_source_id',
                'lead_mobile',
                'lead_email',
                'lead_value',
                'lead_priority',
                'status',
                'sub_status',
                'branch_id',
                'assign_to',
                'created_at'
            )
            ->latest()
            ->paginate($perPage);

        // Transform the data with status labels
        $transformedLeads = $leads->map(function ($lead) {
            return [
                'id' => $lead->id,
                'lead_name' => $lead->lead_name ?? "Unknown",
                'lead_mobile' => $lead->lead_mobile ?? "Unknown",
                'lead_email' => $lead->lead_email ?? "Unknown",
                'lead_value' => $lead->lead_value ?? 0,
                'lead_priority' => $lead->lead_priority ?? "Medium",
                'lead_source' => $lead->leadSource->name ?? "Unknown",
                'status' => $lead->status,
                'sub_status' => $lead->sub_status,
                'assign_to' => $lead->assign_to,
                'created_at' => $lead->created_at ? date('d-M-Y', strtotime($lead->created_at)) : "Unknown",
                'branch_id' => $lead->branch_id,
            ];
        });

        return response()->json([
            'status' => 200,
            'message' => 'Lead list fetched successfully',
            'data' => [
                'current_page' => $leads->currentPage(),
                'last_page' => $leads->lastPage(),
                'per_page' => $leads->perPage(),
                'total' => $leads->total(),
                'next_page' => $leads->nextPageUrl(),
                'prev_page' => $leads->previousPageUrl(),
                'leads' => $transformedLeads,
                'applied_filter' => [
                    'status' => $request->status ?? 'all'
                ]
            ]
        ], 200);
    }

    public function leadSourceList()
    {

      $LeadSource = LeadSource::where('status', 0)->select('name','id')->get();

        if (!$LeadSource) {
            return response()->json([
                'status' => false,
                'message' => 'Lead Source Not found'
            ], 401);
        }

        return response()->json([
            'status'  =>  200,
            'message' => 'Lead Source List successful',
            'data'    =>  $LeadSource
        ], 200);
    }

    public function addLead(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'lead_name' => 'required|string|min:3|max:255',
            'lead_mobile' => 'required|digits_between:10,15',
            'lead_email' => 'nullable|email',
            'lead_value' => 'required|numeric',
            'lead_priority' => 'required|string',
            'lead_source_id' => 'nullable|exists:lead_sources,id',
            'marketing_event_id' => 'nullable|exists:marketing_events,id',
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
            $existingLead = Lead::where('lead_mobile', $request->lead_mobile)->first();

            if ($existingLead) {
                return response()->json([
                    'status' => 409,
                    'message' => 'Lead already exists with this mobile number',
                ], 409); // better status
            }

            $lead = Lead::create([
                'lead_name' => $request->lead_name,
                'lead_mobile' => $request->lead_mobile,
                'lead_email' => $request->lead_email,
                'lead_value' => $request->lead_value ?? 0,
                'lead_priority' => $request->lead_priority ?? 0,
                'lead_source_id' => $request->lead_source_id,
                'branch_id' => $user->branch_id ?? 0,
                'created_by' => $user->staff_id ?? 0,
                'assign_to' => $user->staff_id ?? 0,
                'status'         => 0, // calllog
                'insta_id' => $request->insta_id ?? null,
                'address' => $request->address ?? null,
                'qualification' => $request->qualification ?? null,
            ]);

             // Staff Notification
            $this->sendNotification(
                $user->branch_id,
                $user->staff_id,
                "Staff App",
                "New Lead Created Successfully",
                $request->lead_name,
                $user->staff_id
            );

            return response()->json([
                'status' => 200,
                'message' => 'Lead created successfully',
                'data' => $lead
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to create lead',
                'error' => $e->getMessage() // optional (remove in production)
            ], 500);
        }
    }

    public function addLeadLog(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'lead_name' => 'required|string|min:3|max:255',
            'lead_mobile' => 'required|digits_between:10,15',
            'call_type_id' => 'required',
            'lead_email' => 'nullable|email',
            'lead_value' => 'nullable|numeric',
            'lead_priority' => 'nullable|string',
            'lead_source_id' => 'nullable|exists:lead_sources,id',
            'course_ids' => 'nullable|array',
            'course_ids.*' => 'exists:courses,id',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $user = $request->user();

            $data = [
                'contact_type_id' => $request->call_type_id,
                'lead_name' => $request->lead_name,
                'lead_email' => $request->lead_email,
                'lead_value' => $request->lead_value ?? 0,
                'lead_priority' => $request->lead_priority ?? 0,
                'lead_source_id' => $request->lead_source_id,
                'course_ids' => $request->course_ids,

                'branch_id' => $user->branch_id ?? 0,
                'created_by' => $user->staff_id ?? 0,
                'created_at' => now(),
                'assign_to' => $user->staff_id ?? 0,
            ];

            //  Conditional field
            if ($request->call_type_id == 1) {
                $data['status'] = 0;
            }

            $lead = Lead::updateOrCreate(
                [
                    'lead_mobile' => $request->lead_mobile,
                ],
                $data
            );

            // Staff Notification
            $this->sendNotification(
                $user->branch_id,
                $user->staff_id,
                "Staff App",
                "New Lead Created Successfully",
                $request->lead_name,
                $user->staff_id
            );

            return response()->json([
                'status' => 200,
                'message' => $lead->wasRecentlyCreated
                    ? 'Lead created successfully'
                    : 'Lead updated successfully',
                'data' => $lead
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 500,
                'message' => 'Failed to save lead',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function updateLeadStatus(Request $request, $id)
    {
        $validator = Validator::make($request->all(), [
            'status' => 'required|in:0,1,3,4,5,6,8,9'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'errors' => $validator->errors()
            ], 422);
        }

        $lead = Lead::find($id);

        if (!$lead) {
            return response()->json([
                'status' => 404,
                'message' => 'Lead not found'
            ], 404);
        }

        try {
            $user = $request->user();
            $lead->update([
                'status' => $request->status,
                'updated_by' => $user->staff_id ?? 1
            ]);

            $statusText = [
                0 => 'New',
                1 => 'Inactive',
                3 => 'Contacted',
                4 => 'Interested',
                5 => 'Converted',
                6 => 'Follow-up',
                7 => 'Lost'
            ];

            return response()->json([
                'status' => 200,
                'message' => 'Lead status updated to ' . ($statusText[$request->status] ?? 'Unknown'),
                'data' => $lead
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 500,
                'message' => 'Failed to update status: ' . $e->getMessage()
            ], 500);
        }
    }

    public function updateSubStatus(Request $request, $id)
    {
        try {
            $validator = Validator::make($request->all(), [
                'sub_status' => 'required|in:Walkin,Normal'
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => 422,
                    'errors' => $validator->errors()
                ], 422);
            }

            $lead = Lead::findOrFail($id);
            $lead->sub_status = $request->sub_status;
            $lead->save();

            return response()->json([
                'status' => 200,
                'message' => 'Sub status updated successfully',
                'data' => $lead
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 500,
                'message' => 'Failed to update sub status',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function viewLead($id)
    {
        $lead = Lead::with([
            'leadSource:id,name',
            'marketingEvent:id,event_name'
        ])->find($id);

        if (!$lead) {
            return response()->json([
                'status' => false,
                'message' => 'Lead not found'
            ], 404);
        }

        return response()->json([
            'status' => 200,
            'message' => 'Lead fetched successfully',
            'data' => [
                'id' => $lead->id,
                'lead_name' => $lead->lead_name,
                'lead_mobile' => $lead->lead_mobile,
                'lead_email' => $lead->lead_email,
                'lead_value' => $lead->lead_value,
                'lead_priority' => $lead->lead_priority,
                'status' => $lead->status,

                // lightweight relations
                'lead_source_id' => $lead->leadSource?->id,
                'lead_source' => $lead->leadSource?->name,
                'marketing_event_id' => $lead->marketingEvent?->id,
                'marketing_event' => $lead->marketingEvent?->event_name,
            ]
        ], 200);
    }

    public function updateLead(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'lead_id' => 'required',
            'lead_name' => 'required|string|min:3|max:255',
            'lead_mobile' => 'required|digits_between:10,15',
            'lead_email' => 'nullable|email',
            'lead_value' => 'required|numeric',
            'lead_priority' => 'required|string',
            'lead_source_id' => 'nullable|exists:lead_sources,id',
            'marketing_event_id' => 'nullable|exists:marketing_events,id',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $user = $request->user();
            $id =$request->lead_id;

            //  Find lead
            $lead = Lead::find($id);

            if (!$lead) {
                return response()->json([
                    'status' => 404,
                    'message' => 'Lead not found'
                ], 404);
            }

            //  Check duplicate mobile (exclude current lead)
            $existingLead = Lead::where('lead_mobile', $request->lead_mobile)
                ->where('id', '!=', $id)
                ->first();

            if ($existingLead) {
                return response()->json([
                    'status' => 409,
                    'message' => 'Another lead already exists with this mobile number',
                ], 409);
            }

            //  Update lead
            $lead->update([
                'lead_name' => $request->lead_name,
                'lead_mobile' => $request->lead_mobile,
                'lead_email' => $request->lead_email,
                'lead_value' => $request->lead_value ?? 0,
                'lead_priority' => $request->lead_priority ?? 0,
                'lead_source_id' => $request->lead_source_id,
                'marketing_event_id' => $request->marketing_event_id,
                'updated_by' => $user->staff_id ?? 0,
            ]);

            return response()->json([
                'status' => 200,
                'message' => 'Lead updated successfully',
                'data' => $lead
              ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to update lead',
                'error' => $e->getMessage()
            ], 500);
        }
    }

     public function getLeads(Request $request)
    {
        $user = $request->user();

        $lead = Lead::where('branch_id', $user->branch_id)->whereNotIn('status', [2,7,1])->select('id','lead_name')
            ->where(function ($q) use ($user) {
                $q->where('assign_to', $user->staff_id)
                ->orWhere('created_by', $user->staff_id);
            })
            ->get();

        if ($lead->isEmpty()) {
            return response()->json([
                'status' => 404,
                'message' => 'Lead not found'
            ], 404);
        }

        return response()->json([
            'status' => 200,
            'message' => 'Lead retrieved successfully',
            'data' => $lead
        ], 200);
    }

    public function listReminders(Request $request)
    {
        $user = $request->user();

        $query = Reminder::with([
            'lead:id,lead_name,lead_mobile,lead_email,lead_value,lead_priority,status',
            'assignedStaff:id,staff_name'
        ])->where('branch_id', $user->branch_id)
            ->where(function ($q) use ($user) {
                $q->where('assign_to', $user->staff_id)
                ->orWhere('created_by', $user->staff_id);
            });

        // Filters
        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                ->orWhere('description', 'like', "%{$search}%")
                ->orWhereHas('lead', function ($l) use ($search) {
                    $l->where('lead_name', 'like', "%{$search}%")
                        ->orWhere('lead_mobile', 'like', "%{$search}%");
                });
            });
        }

        if ($request->filled('priority')) {
            $query->where('priority', $request->priority);
        }

        if ($request->filled('mode')) {
            $query->where('mode', $request->mode);
        }

        if ($request->filled('date_from')) {
            $query->whereDate('reminder_date', '>=', $request->date_from);
        }

        if ($request->filled('date_to')) {
            $query->whereDate('reminder_date', '<=', $request->date_to);
        }

        // Sorting
        $query->orderBy(
            $request->sort_by ?? 'reminder_date',
            $request->sort_order ?? 'asc'
        );

        // Pagination
        $perPage = $request->per_page ?? 10;
        $page = $request->page ?? 1;

        $paginated = $query->paginate($perPage);

        //  CUSTOM RESPONSE (IMPORTANT)
        $data = [
            'items' => $paginated->items(), // only data array
            'pagination' => [
                'current_page' => $paginated->currentPage(),
                'per_page' => $paginated->perPage(),
                'total' => $paginated->total(),
                'last_page' => $paginated->lastPage(),
                'has_more' => $paginated->hasMorePages(),
            ]
        ];

        //  Optimized counts (single query)
        $statusCounts = Reminder::selectRaw("
            COUNT(*) as all_count,
            SUM(status = 'pending') as pending,
            SUM(status = 'completed') as completed
        ")->first();

        return response()->json([
            'status' => 200,
            'message' => 'Reminders retrieved successfully',
            'data' => $data,
            'status_counts' => [
                'all' => (int) $statusCounts->all_count,
                'pending' => (int) $statusCounts->pending,
                'completed' => (int) $statusCounts->completed,
            ]
        ]);
    }

    public function addReminder(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'title' => 'required|string|min:2|max:255',
            'lead_id' => 'required|exists:leads,id',
            'priority' => 'required|in:low,medium,high',
            'mode' => 'required|in:Call,WhatsApp,Visit,Email',
            'reminder_date' => 'required',
            'reminder_time' => 'required',
            'description' => 'nullable|string|max:1000',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $user = $request->user();


            $reminder = Reminder::create([
                'title' => $request->title,
                'lead_id' => $request->lead_id,
                'priority' => $request->priority,
                'mode' => $request->mode,
                'reminder_date' => $request->reminder_date,
                'reminder_time' => $request->reminder_time,
                'description' => $request->description,
                'assign_to' => $user->staff_id ?? 0,
                'status' => 'pending',
                'created_by' => $user->staff_id ?? 1,
                'branch_id' => $user->branch_id ?? 1,
            ]);

            // Log reminder creation
            $this->logLeadHistory(
                $request->lead_id,
                'reminder_created',
                'reminder',
                null,
                null,
                ['reminder_id' => $reminder->id, 'title' => $reminder->title],
                "Reminder created: {$reminder->title}"
            );

             $this->sendNotification(
                $user->branch_id,
                $user->staff_id,
                "Staff App",
                "Your Reminder Added Succesfully",
                "Reminder: {$reminder->title}",
                $user->staff_id
            );

            return response()->json([
                'status' => 200,
                'message' => 'Reminder created successfully',
                'data' => $reminder
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 500,
                'message' => 'Failed to create reminder: ' . $e->getMessage()
            ], 500);
        }
    }
    public function contactTypesList(Request $request)
    {
        $contact = ContactType::where('status', 0)
            ->select('id', 'name')
            ->get();

        if ($contact->isEmpty()) {
            return response()->json([
                'status' => 404,
                'message' => 'No Contact Type found',
                'data' => []
            ], 404);
        }

        return response()->json([
            'status' => 200,
            'message' => 'Contact Type Data',
            'data' => $contact
        ]);
    }
    // student convert
     public function courseList(Request $request)
    {
        $courses = Course::where('status', 0)
            ->select('id', 'course_name', 'duration', 'fees')
            ->orderBy('id', 'desc')
            ->get();

        if ($courses->isEmpty()) {
            return response()->json([
                'status' => 404,
                'message' => 'No courses found',
                'data' => []
            ], 404);
        }

        return response()->json([
            'status' => 200,
            'message' => 'Course Data',
            'data' => $courses
        ]);
    }
    public function listByCourse(Request $request, $courseId)
    {
        $batches = Batch::where('course_id', $courseId)
            ->select('id', 'batch_name')
            ->orderBy('id', 'desc')
            ->get();

        if ($batches->isEmpty()) {
            return response()->json([
                'status' => 404,
                'message' => 'No batches found for this course',
                'data' => []
            ], 404);
        }

        return response()->json([
            'status' => 200,
            'message' => 'Batches Data',
            'data' => $batches
        ]);
    }
     public function convertToStudent(Request $request)
    {


        $validator = Validator::make($request->all(), [
            'lead_id' => 'required|exists:leads,id',
            'course_id' => 'required|exists:courses,id',
            'batch_id' => 'required|exists:batches,id',
            'enrollment_date' => 'required|date',
            'fees_paid' => 'nullable|numeric|min:0',
            'user_name' => 'required|string|unique:students,user_name',
            'password' => 'required|string|min:6',
            'total_fees' => 'required|numeric|min:0',
            'transaction_id' => 'nullable|string',
            'remarks' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

         $lead = Lead::find($request->lead_id);

        if (!$lead) {
            return response()->json([
                'status' => false,
                'message' => 'Lead not found'
            ], 404);
        }

        try {
            DB::beginTransaction();

            // Generate invoice number
            $student_id = $this->generateStudentNumber($lead->branch_id);

            // Create student from lead
             $student = Student::create([
                'student_name' => $lead->lead_name,
                'std_id' => $student_id,
                'student_mobile' => $lead->lead_mobile,
                'student_email' => $lead->lead_email,
                'enrollment_date' => $request->enrollment_date,
                'emergency_contact_number' => $request->emg_contact,
                'emergency_contact_name' => $request->emg_name,
                'address' => $request->address,
                'dob' => $request->dob,
                'user_name' => $request->user_name,
                'password' => Hash::make($request->password),
                'decode' => $request->password,
                'lead_id' => $lead->id,
                'branch_id' => $lead->branch_id,
                'created_by' => auth()->user()->staff_id ?? 1,
            ]);

            // Get course and batch details
            $course = Course::find($request->course_id);
            $batch = Batch::find($request->batch_id);

            // Calculate total fees
            $totalFees = $request->total_fees;
            $feesPaid = $request->fees_paid ?? 0;
            $balanceAmount = $totalFees - $feesPaid;

            // Create training record
            $training = Training::create([
                'branch_id' => $lead->branch_id,
                'student_id' => $student->id,
                'course_id' => $request->course_id,
                'batch_id' => $request->batch_id,
                'staff_id' => $request->staff_id ?? null,
                'total_fees' => $totalFees,
                'fees_paid' => $feesPaid,
                'balance_amount' => $balanceAmount,
                'enrollment_date' => $request->enrollment_date,
                'payment_mode' => 1,
                'status' => $feesPaid > 0 ? 'active' : 'pending_payment',
                'created_by' => auth()->user()->staff_id ?? 1,
            ]);

            // Generate invoice number
            $invoiceNumber = $this->generateInvoiceNumber($lead->branch_id);

            // Create transaction for payment (if any)
            $transaction = null;
            if ($feesPaid > 0) {
                $transaction = Transaction::create([
                    'branch_id' => $lead->branch_id,
                    'type' => 'credit',
                    'source_type' => 'training',
                    'source_id' => $training->id,
                    'student_id' => $student->id,
                    'total' => $feesPaid,
                    'credit' => $feesPaid,
                    'debit' => 0,
                    'invoice_no' => $invoiceNumber,
                    'payment_mode' => 1,
                    'transaction_id' => $request->transaction_id,
                    'remarks' => $request->remarks,
                    'transaction_date' => now(),
                    'created_by' => auth()->user()->staff_id ?? 1,
                    'status' => 'completed'
                ]);
            }

            // Update lead status to Converted (5)
            $lead->update([
                'status' => 5,
                'converted_to_student' => true,
                'converted_at' => now(),
                'student_id' => $student->id
            ]);

            // Log the conversion
            $this->logLeadHistory(
                $lead->id,
                'converted_to_student',
                'conversion',
                null,
                null,
                [
                    'student_id' => $student->id,
                    'course_id' => $request->course_id,
                    'batch_id' => $request->batch_id,
                    'total_fees' => $totalFees,
                    'fees_paid' => $feesPaid
                ],
                "Lead converted to student successfully"
            );

            DB::commit();

            return response()->json([
                'status' => 200,
                'message' => 'Lead converted to student successfully',
                'data' => [
                    'student' => $student,
                    'training' => $training,
                    'transaction' => $transaction,
                    'invoice_number' => $invoiceNumber,
                    'balance_amount' => $balanceAmount
                ]
            ], 200);

        } catch (\Exception $e) {
            DB::rollback();

            return response()->json([
                'status' => false,
                'message' => 'Failed to convert lead: ' . $e->getMessage()
            ], 500);
        }
    }
      private function generateStudentNumber($branchId)
    {
        $branch = Branch::find($branchId);
        $branchCode = $branch->code ?? 'BR';

        $year = date('Y');
        $month = date('m');

        // Get last invoice number for this branch and year
        $lastInvoice = Student::where('branch_id', $branchId)
            ->whereYear('created_at', $year)
            ->orderBy('id', 'desc')
            ->first();

        if ($lastInvoice && $lastInvoice->std_id) {
            $lastNumber = explode('/', $lastInvoice->std_id);
            $lastNumber = end($lastNumber);
            $newNumber = str_pad((int)$lastNumber + 1, 4, '0', STR_PAD_LEFT);
        } else {
            $newNumber = '0001';
        }

        // Format: INV/BR/2025/04/0001
        return "STU/{$branchCode}/{$year}/{$month}/{$newNumber}";
    }

     private function generateInvoiceNumber($branchId)
    {
        $branch = Branch::find($branchId);
        $branchCode = $branch->code ?? 'BR';

        $year = date('Y');
        $month = date('m');

        // Get last invoice number for this branch and year
        $lastInvoice = Transaction::where('branch_id', $branchId)
            ->whereYear('created_at', $year)
            ->orderBy('id', 'desc')
            ->first();

        if ($lastInvoice && $lastInvoice->invoice_no) {
            $lastNumber = explode('/', $lastInvoice->invoice_no);
            $lastNumber = end($lastNumber);
            $newNumber = str_pad((int)$lastNumber + 1, 4, '0', STR_PAD_LEFT);
        } else {
            $newNumber = '0001';
        }

        // Format: INV/BR/2025/04/0001
        return "INV/{$branchCode}/{$year}/{$month}/{$newNumber}";
    }

      public function usernameCheckStudent(Request $request)
    {
        $request->validate([
            'username' => 'required|string'
        ]);

        $username = $request->username;
        $staffId = $request->staff_id; // For update scenario
        $name = $request->name;
        $mobile = $request->mobile;

        // Check if username exists
        $query = Student::where('user_name', $username);

        if ($staffId) {
            $query->where('id', '!=', $staffId);
        }

        $exists = $query->exists();

        if (!$exists) {
            return response()->json([
                'status' => 200,
                'available' => true,
                'message' => 'Username is available',
                'suggestions' => []
            ]);
        }

        // Generate username suggestions (now returns array)
        $suggestions = $this->generateUsernameSuggestions($name, $mobile);

        // Filter out already taken suggestions
        $availableSuggestions = [];

        foreach ($suggestions as $suggestion) {
            if (!Student::where('user_name', $suggestion)->exists()) {
                $availableSuggestions[] = $suggestion;
            }
        }

        return response()->json([
            'status' => 200,
            'available' => false,
            'message' => 'Username already taken',
            'suggestions' => array_slice($availableSuggestions, 0, 5)
        ]);
    }

     private function generateUsernameSuggestions($name, $mobile)
    {
        $suggestions = [];

        // Clean the name
        $cleanName = strtolower(preg_replace('/[^a-zA-Z0-9]/', '', $name));
        $cleanName = substr($cleanName, 0, 15); // Limit length

        // Get last 4 digits of mobile
        $mobileLast4 = substr($mobile, -4);

        // Generate various combinations
        $suggestions[] = $cleanName . $mobileLast4;
        $suggestions[] = $cleanName . rand(100, 999);
        $suggestions[] = substr($cleanName, 0, 5) . $mobileLast4;
        $suggestions[] = $mobileLast4 . $cleanName;
        $suggestions[] = $cleanName . date('d');
        $suggestions[] = $cleanName . date('dm');
        $suggestions[] = substr($cleanName, 0, 3) . $mobileLast4 . rand(10, 99);
        $suggestions[] = $cleanName . '_' . $mobileLast4;
        $suggestions[] = $cleanName . rand(1000, 9999);

        // Remove duplicates
        $suggestions = array_unique($suggestions);

        // Remove empty suggestions
        $suggestions = array_filter($suggestions);

        return array_values($suggestions);
    }

     public function dashboardsales(Request $request)
    {
        $user = $request->user();

        // =========================
        // DATE FILTERS
        // =========================
        $startOfMonth = Carbon::now()->startOfMonth();
        $endOfMonth = Carbon::now()->endOfMonth();

        $todayStart = Carbon::now()->startOfDay();
        $todayEnd = Carbon::now()->endOfDay();

        // =========================
        // BASE CALL LOG (MONTH)
        // =========================
        $baseQuery = CallLog::where('branch_id', $user->branch_id)
            ->where('staff_id', $user->staff_id)
            ->whereNotIn('status', [2])
            ->whereBetween('call_startdate', [$startOfMonth, $endOfMonth]);

        // =========================
        // 1. BOARD OVERVIEW (MONTH)
        // =========================
        $boardOverview = (clone $baseQuery)->selectRaw("
            COUNT(*) as total_calls,
            SUM(CASE WHEN lead_id IS NOT NULL THEN 1 ELSE 0 END) as new_leads,
            SUM(CASE WHEN status = 5 THEN 1 ELSE 0 END) as conversions
        ")->first();

        //  FOLLOW UPS FROM REMINDER TABLE
        $followUps = Reminder::where('branch_id', $user->branch_id)
            ->where(function ($q) use ($user) {
                $q->where('assign_to', $user->staff_id)
                ->orWhere('created_by', $user->staff_id);
            })
            ->whereBetween('created_at', [$startOfMonth, $endOfMonth])
            ->count();

        // =========================
        // 2. CALL ACTIVITY (TODAY)
        // =========================
        $callActivity = CallLog::where('branch_id', $user->branch_id)
            ->where('staff_id', $user->staff_id)
            ->whereNotIn('status', [2])
            ->whereBetween('call_startdate', [$todayStart, $todayEnd])
            ->selectRaw("
                COUNT(*) as total,
                SUM(CASE WHEN call_type = 'missed' THEN 1 ELSE 0 END) as missed,
                SUM(CASE WHEN call_type = 'incoming' THEN 1 ELSE 0 END) as incoming,
                SUM(CASE WHEN call_type = 'outgoing' THEN 1 ELSE 0 END) as outgoing,
                SUM(CASE WHEN call_type = 'rejected' THEN 1 ELSE 0 END) as rejected,
                SUM(CASE WHEN call_type = 'not_answered' THEN 1 ELSE 0 END) as not_answered
            ")->first();

        // =========================
        // 3. PRIORITY LEADS
        // =========================
        $priorityLeads = Lead::where('branch_id', $user->branch_id)
            ->whereIn('lead_priority', ['high', 'urgent'])
            ->where(function ($q) use ($user) {
                $q->where('assign_to', $user->staff_id)
                ->orWhere('created_by', $user->staff_id);
            })
            ->whereNotIn('status', [2,7])
            ->select('id', 'lead_name', 'lead_mobile', 'lead_email', 'lead_value', 'lead_priority', 'status', 'branch_id')
            ->orderBy('id', 'desc')
            ->limit(10)
            ->get();

        $leadCounts = Lead::where('branch_id', $user->branch_id)
            ->where(function ($q) use ($user) {
                $q->where('assign_to', $user->staff_id)
                ->orWhere('created_by', $user->staff_id);
            })
             ->whereBetween('created_at', [$todayStart, $todayEnd])
            ->whereNotIn('status', [2,7])
            ->count();

        $leadConversions = Lead::where('branch_id', $user->branch_id)
            ->where(function ($q) use ($user) {
                $q->where('assign_to', $user->staff_id)
                ->orWhere('created_by', $user->staff_id);
            })
             ->whereBetween('created_at', [$startOfMonth, $endOfMonth])
            ->where('status', 5)
            ->count();


        // =========================
        // 4. New not started task
        // =========================

        $query = Task::select([
                'id',
                'task_name',
                'notes',
                'priority',
                'due_date',
                'due_time',
                'status'
            ])
            ->with([
                'department:id,name',
                'assignedByStaff:id,staff_name,profile_image_url'
            ])
            ->where('assigned_staff_id', $user->staff_id)
            ->where('status', "todo")
            ->where('branch_id', $user->branch_id);

        //  Pagination (instead of get())
        $tasks = $query->orderBy('due_date', 'asc')->paginate(10);

        //  Transform paginated data
        $formattedTasks = collect($tasks->items())->map(function ($task) {
            return [
                'id' => $task->id,
                'task_name' => $task->task_name,
                'notes' => $task->notes,
                'priority' => $task->priority,

                'due_date' => $task->due_date
                    ? Carbon::parse($task->due_date)->format('d-m-Y')
                    : null,

                'due_time' => $task->due_time
                    ? Carbon::parse($task->due_time)->format('h:i A')
                    : null,

                'status' => $task->status,
            ];
        });


        //  Stats (based on full query, not just current page)
        $allTasks = $query->get();

        // =========================
        // RESPONSE
        // =========================
        return response()->json([
            'status' => 200,
            'message' => 'Dashboard retrieved successfully',
            'data' => [
                'board_overview' => [
                    [
                        'total_calls' => (int)($boardOverview->total_calls ?? 0),
                        'new_leads' => (int)($leadCounts ?? 0),
                        'follow_ups' => (int)($followUps ?? 0),
                        'conversions' => (int)($leadConversions ?? 0),
                    ]
                ],

                'call_activity' => [
                    [
                        'total' => (int)($callActivity->total ?? 0),
                        'missed' => (int)($callActivity->missed ?? 0),
                        'incoming' => (int)($callActivity->incoming ?? 0),
                        'outgoing' => (int)($callActivity->outgoing ?? 0),
                        'rejected' => (int)($callActivity->rejected ?? 0),
                        'not_answered' => (int)($callActivity->not_answered ?? 0),
                    ]
                ],

                // 'priority_leads' => $priorityLeads,
                'task' => $formattedTasks,
            ]
        ]);
    }

     public function dashboardCommon(Request $request)
    {
        $user = $request->user();

        $staff = Staff::find($user->staff_id);

       $queryTask = OnboardTask::select([
            'id',
            'task_name',
            'notes',
            'priority',
            'department_id',
            'due_days',
            'status'
        ])
        ->with([
            'department:id,name',
            'checklists:id,name,description,department_id'
        ])
        ->where('department_id', $staff->department_id)
        ->where('branch_id', $user->branch_id)
        ->whereDoesntHave('tasks', function ($q) use ($user) {
            $q->where('assigned_staff_id', $user->staff_id);
        });

        //  Pagination (instead of get())
        $tasks = $queryTask
        ->orderBy('created_at', 'asc')
        ->paginate(10);


        //  Transform paginated data
        $formattedOnboardTasks = collect($tasks->items())->map(function ($task) use ($staff) {

            // Days passed since DOJ
            $elapsedDays = Carbon::parse($staff->doj)->diffInDays(Carbon::today());

            // Remaining days
            $remainingDays = max($task->due_days - $elapsedDays, 0);

            return [
                'id' => $task->id,
                'task_name' => $task->task_name,
                'notes' => $task->notes,
                'priority' => $task->priority,
                'due_days' => $remainingDays,
                'status' => $task->status,
                'checklists' => $task->checklists->map(function ($checklist) {
                    return [
                        'id' => $checklist->id,
                        'name' => $checklist->name,
                        'description' => $checklist->description
                    ];
                })
            ];
        });

        // =========================
        // RESPONSE
        // =========================
        return response()->json([
            'status' => 200,
            'message' => 'Dashboard retrieved successfully',
            'data' => [
                'onboard_task' => $formattedOnboardTasks,
            ]
        ]);
    }




    //production
    public function getStaffbatches(Request $request)
    {
        $user = $request->user();
        $today = Carbon::today();

        $query = Batch::with([
            'trainer:id,staff_name',
            'course:id,course_name',
        ])
        ->where('branch_id', $user->branch_id)
        ->where('trainer_id', $user->staff_id)
        ->where('status', 0);

        // Filter: Include batches that are either:
        // 1. Not ended yet (end_date >= today) OR
        // 2. Have active extended batches after end_date
        $query->where(function($q) use ($today) {
            // Batches that haven't ended yet
            $q->whereDate('end_date', '>=', $today)
            // OR batches that have active extended batches
            ->orWhereHas('extendedBatches', function($sub) use ($today) {
                $sub->where('date', '>=', $today)
                    ->where('status', 1); // Active extended batches
            });
        });

        // SEARCH
        if ($request->filled('search')) {
            $search = $request->search;

            $query->where(function ($q) use ($search) {
                $q->where('batch_name', 'like', "%{$search}%")
                ->orWhere('capacity', 'like', "%{$search}%")
                ->orWhereHas('trainer', function ($s) use ($search) {
                    $s->where('staff_name', 'like', "%{$search}%");
                });
            });
        }

        // PAGINATION
        $perPage = $request->per_page ?? 10;

        $batches = $query
            ->select([
                'id',
                'batch_name',
                'course_id',
                'trainer_id',
                'batch_mode',
                'start_date',
                'end_date',
                'start_time',
                'end_time',
                'capacity',
                'status',
                'branch_id',
            ])
            ->latest()
            ->paginate($perPage);

        $batches->getCollection()->transform(function ($batch) use ($today) {
            $startDate = Carbon::parse($batch->start_date);
            $endDate = Carbon::parse($batch->end_date);

            // Check if batch has active extended batches
            $hasActiveExtendedBatches = ExtendedBatch::where('batch_id', $batch->id)
                ->where('date', '>=', $today)
                ->where('status', 1) // Active
                ->exists();

            // Check if batch is active (not ended or has extended batches)
            $isActive = $endDate->gte($today) || $hasActiveExtendedBatches;

            // Fix invalid date case
            if ($endDate->lt($startDate)) {
                $durationText = 'Invalid date';
                $progress = 0;
            } else {
                // Duration (Months / Years)
                $months = round($startDate->floatDiffInMonths($endDate));
                $years = floor($months / 12);
                $remainingMonths = $months % 12;

                if ($years > 0) {
                    $durationText = $years . ' Year' . ($years > 1 ? 's ' : ' ');
                    if ($remainingMonths > 0) {
                        $durationText .= $remainingMonths . ' Month' . ($remainingMonths > 1 ? 's' : '');
                    }
                } else {
                    $durationText = $months . ' Month' . ($months > 1 ? 's' : '');
                }

                // Progress %
                if ($today->lt($startDate)) {
                    $progress = 0;
                } elseif ($today->gt($endDate) && !$hasActiveExtendedBatches) {
                    $progress = 100;
                } elseif ($today->gt($endDate) && $hasActiveExtendedBatches) {
                    // Batch ended but has extended batches - keep progress at 99% until extended batches are completed
                    $progress = 99;
                } else {
                    $totalDays = $startDate->diffInDays($endDate);
                    $completedDays = $startDate->diffInDays($today);
                    $progress = $totalDays > 0 ? round(($completedDays / $totalDays) * 100) : 0;
                }
            }

            // Hours calculation
            $startTime = Carbon::parse($batch->start_time);
            $endTime = Carbon::parse($batch->end_time);
            $minutes = $startTime->diffInMinutes($endTime);
            $hours = floor($minutes / 60);
            $remainingMinutes = $minutes % 60;

            if ($hours > 0) {
                $hoursText = $hours . ' Hour' . ($hours > 1 ? 's' : '');
                if ($remainingMinutes > 0) {
                    $hoursText .= ' ' . $remainingMinutes . ' Min';
                }
            } else {
                $hoursText = $minutes . ' Min';
            }

            // Get total days and completed days from schedules
            $totalDays = Schedule::where('batch_id', $batch->id)
                ->where('staff_id', $batch->trainer_id)
                ->count();
            $completeDays = Schedule::where('batch_id', $batch->id)
                ->where('staff_id', $batch->trainer_id)
                ->where('status', 2)
                ->count();

            // Get active extended batches count
            $activeExtendedCount = ExtendedBatch::where('batch_id', $batch->id)
                ->where('date', '>=', $today)
                ->where('status', 1)
                ->count();

            return [
                'id' => $batch->id,
                'batch_name' => $batch->batch_name,
                'course' => [
                    'id' => $batch->course->id ?? null,
                    'name' => $batch->course->course_name ?? null
                ],
                'trainer' => [
                    'id' => $batch->trainer->id ?? null,
                    'name' => $batch->trainer->staff_name ?? null
                ],
                'mode' => $batch->batch_mode,
                'start_date' => $startDate->format('d-M-Y'),
                'end_date' => $endDate->format('d-M-Y'),
                'start_time' => $startTime->format('h:i A'),
                'end_time' => $endTime->format('h:i A'),
                'capacity' => $batch->capacity,
                'duration' => $durationText,
                'hours_per_day' => $hoursText,
                'progress' => $progress,
                'total_days' => $totalDays,
                'complete_days' => $completeDays,
                'is_active' => $isActive,
                'has_active_extended' => $hasActiveExtendedBatches,
                'active_extended_count' => $activeExtendedCount,
                'status' => $batch->status
            ];
        });

        return response()->json([
            'status' => 200,
            'message' => 'Batch list fetched successfully',
            'data' => [
                'items' => $batches->items(),
                'pagination' => [
                    'current_page' => $batches->currentPage(),
                    'last_page' => $batches->lastPage(),
                    'per_page' => $batches->perPage(),
                    'total' => $batches->total(),
                    'has_more' => $batches->hasMorePages(),
                ]
            ]
        ], 200);
    }


    public function getStaffbatcheId(Request $request)
    {
        $user = $request->user();

        $batch = Batch::with([
            'trainer:id,staff_name',
            'course:id,course_name',
        ])
        ->where('id', $request->batch_id)
        ->where('trainer_id', $user->staff_id)
        ->where('status', 0)
        ->select([
            'id',
            'batch_name',
            'course_id',
            'trainer_id',
            'batch_mode',
            'start_date',
            'end_date',
            'start_time',
            'end_time',
            'capacity',
            'status',
            'branch_id',
        ])
        ->first();

        if (!$batch) {
            return response()->json([
                'status' => 404,
                'message' => 'Batch not found or you do not have access'
            ], 404);
        }

        // Get student count for this batch
        $studentCount = Training::where('batch_id', $batch->id)
            ->where('status', 'Active')
            ->count();

        // Transform batch data
        $startDate = Carbon::parse($batch->start_date);
        $endDate = Carbon::parse($batch->end_date);
        $today = Carbon::today();

        // Fix invalid date case
        if ($endDate->lt($startDate)) {
            $durationText = 'Invalid date';
            $progress = 0;
        } else {
            // Duration (Months / Years)
            $months = round($startDate->floatDiffInMonths($endDate));
            $years = floor($months / 12);
            $remainingMonths = $months % 12;

            if ($years > 0) {
                $durationText = $years . ' Year' . ($years > 1 ? 's ' : ' ');
                if ($remainingMonths > 0) {
                    $durationText .= $remainingMonths . ' Month' . ($remainingMonths > 1 ? 's' : '');
                }
            } else {
                $durationText = $months . ' Month' . ($months > 1 ? 's' : '');
            }

            // Progress %
            if ($today->lt($startDate)) {
                $progress = 0;
            } elseif ($today->gt($endDate)) {
                $progress = 100;
            } else {
                $totalDays = $startDate->diffInDays($endDate);
                $completedDays = $startDate->diffInDays($today);
                $progress = $totalDays > 0 ? round(($completedDays / $totalDays) * 100) : 0;
            }
        }

        // Hours calculation
        $startTime = Carbon::parse($batch->start_time);
        $endTime = Carbon::parse($batch->end_time);
        $minutes = $startTime->diffInMinutes($endTime);
        $hours = floor($minutes / 60);
        $remainingMinutes = $minutes % 60;

        if ($hours > 0) {
            $hoursText = $hours . ' Hour' . ($hours > 1 ? 's' : '');
            if ($remainingMinutes > 0) {
                $hoursText .= ' ' . $remainingMinutes . ' Min';
            }
        } else {
            $hoursText = $minutes . ' Min';
        }

        // ========== REGULAR SCHEDULES (from schedules table) ==========
        $schedules = Schedule::where('batch_id', $batch->id)
            ->orderBy('date', 'asc')
            ->orderBy('start_time', 'asc')
            ->get()
            ->map(function($schedule) {
                // Get the title (priority: subtopic > topic > module)
                $title = null;
                if ($schedule->subtopic_id) {
                    $subtopic = Subtopic::find($schedule->subtopic_id);
                    $title = $subtopic ? $subtopic->name : null;
                }
                if (!$title && $schedule->topic_id) {
                    $topic = Topic::find($schedule->topic_id);
                    $title = $topic ? $topic->name : null;
                }
                if (!$title && $schedule->module_id) {
                    $module = CourseModule::find($schedule->module_id);
                    $title = $module ? $module->module_title : null;
                }

                return [
                    'id' => $schedule->id,
                    'module_id' => $schedule->module_id,
                    'date' => $schedule->date ? Carbon::parse($schedule->date)->format('d-M-Y') : null,
                    'duration' => $schedule->duration,
                    'title' => $title,
                    'status' => $schedule->status
                ];
            });

        // ========== EXTENDED SESSIONS (from extended_batches table) ==========
        $extendedSessions = ExtendedBatch::where('batch_id', $batch->id)
            ->where('staff_id', $user->staff_id)
            ->orderBy('date', 'asc')
            ->orderBy('start_time', 'asc')
            ->get()
            ->map(function($extended) {
                // Get the schedule details to get module/topic info
                $schedule = Schedule::find($extended->schedule_id);

                // Get the title from schedule
                $title = null;
                if ($schedule) {
                    if ($schedule->subtopic_id) {
                        $subtopic = Subtopic::find($schedule->subtopic_id);
                        $title = $subtopic ? $subtopic->name : null;
                    }
                    if (!$title && $schedule->topic_id) {
                        $topic = Topic::find($schedule->topic_id);
                        $title = $topic ? $topic->name : null;
                    }
                    if (!$title && $schedule->module_id) {
                        $module = CourseModule::find($schedule->module_id);
                        $title = $module ? $module->module_title : null;
                    }
                }

                return [
                    'id' => $extended->id,
                    'module_id' => $schedule ? $schedule->module_id : 'null',
                    'date' => $extended->date ? Carbon::parse($extended->date)->format('d-M-Y') : 'null',
                    'duration' => $extended->duration,
                    'title' => $title,
                    'status' => $extended->status
                ];
            });

        // Get course modules for materials
        $courseModules = CourseModule::where('course_id', $batch->course_id)
            ->orderBy('order', 'asc')
            ->get()
            ->map(function ($module) {
                //  Check if file_path exists and is not empty
                $filePath = $module->file_path;

                //  Return empty string if no file path, otherwise return the URL
                $fileUrl = (!empty($filePath) && $filePath !== '')
                    ? url($filePath)
                    : '';

                return [
                    'id' => $module->id,
                    'title' => $module->module_title,
                    'file_path' => $fileUrl, //  Always returns string, never null
                ];
            })
            ->filter(function ($module) {
                return !empty($module['file_path']);
            })
            ->values();

        $totalDays = Schedule::where('batch_id', $batch->id)->where('staff_id', $user->staff_id)
            ->count();
        $completeDays = Schedule::where('batch_id', $batch->id)->where('staff_id', $user->staff_id)
            ->where('status', 2)
            ->count();

             // Check if there are any extended sessions
        $hasExtendedSessions = $extendedSessions->count() > 0;

        // Prepare final response with formatted dates
        $batchData = [
            'id' => $batch->id,
            'batch_name' => $batch->batch_name,
            'course' => [
                'id' => $batch->course->id,
                'name' => $batch->course->course_name
            ],
            'trainer' => [
                'id' => $batch->trainer->id,
                'name' => $batch->trainer->staff_name
            ],
            'duration' => $durationText,
            'start_date' => Carbon::parse($batch->start_date)->format('d-M-Y'),
            'end_date' => Carbon::parse($batch->end_date)->format('d-M-Y'),
            'student_count' => $studentCount,
            'hours_per_day' => $hoursText,
            'progress' => $progress,
            'total_days' => $totalDays,
            'complete_days' => $completeDays,
            'total_modules' => $courseModules->count(),
            'total_sessions' => $schedules->count(),
            'is_extended_sessions' => $hasExtendedSessions
        ];

        return response()->json([
            'status' => 200,
            'message' => 'Batch data fetched successfully',
            'data' => [
                'batch' => $batchData,
                'sessions' => $schedules,
                'extended_sessions' => $extendedSessions,
                'materials' => $courseModules,
            ]
        ], 200);
    }

    public function getStaffSessionId(Request $request)
    {
        $user = $request->user();
        $scheduleId = $request->schedule_id;

        // Get the schedule/session with all relationships
        $session = Schedule::with([
            'batch:id,batch_name,start_date,end_date,start_time,end_time',
            'course:id,course_name',
            'module:id,module_title,duration,description',
            'module.topics:id,module_id,topic_title',
        ])
        ->where('id', $scheduleId)
        ->first();

        if (!$session) {
            return response()->json([
                'status' => 404,
                'message' => 'Session not found'
            ], 404);
        }

        // Verify that this session belongs to a batch assigned to this trainer
        $batch = Batch::where('id', $session->batch_id)
            // ->where('trainer_id', $user->staff_id)
            ->where('status', 0)
            ->first();

        if (!$batch) {
            return response()->json([
                'status' => 403,
                'message' => 'You do not have access to this session'
            ], 403);
        }

        // Calculate batch duration and progress
        $startDate = Carbon::parse($batch->start_date);
        $endDate = Carbon::parse($batch->end_date);
        $today = Carbon::today();

        // Duration calculation
        if ($endDate->lt($startDate)) {
            $durationText = 'Invalid date';
            $progress = 0;
        } else {
            $months = round($startDate->floatDiffInMonths($endDate));
            $years = floor($months / 12);
            $remainingMonths = $months % 12;

            if ($years > 0) {
                $durationText = $years . ' Month' . ($years > 1 ? 's ' : ' ');
                if ($remainingMonths > 0) {
                    $durationText .= $remainingMonths . ' Month' . ($remainingMonths > 1 ? 's' : '');
                }
            } else {
                $durationText = $months . ' Month' . ($months > 1 ? 's' : '');
            }

            // Progress calculation
            if ($today->lt($startDate)) {
                $progress = 0;
            } elseif ($today->gt($endDate)) {
                $progress = 100;
            } else {
                $totalDays = $startDate->diffInDays($endDate);
                $completedDays = $startDate->diffInDays($today);
                $progress = $totalDays > 0 ? round(($completedDays / $totalDays) * 100) : 0;
            }
        }

        // Hours per day calculation
        $startTime = Carbon::parse($batch->start_time);
        $endTime = Carbon::parse($batch->end_time);
        $minutes = $startTime->diffInMinutes($endTime);
        $hours = floor($minutes / 60);
        $remainingMinutes = $minutes % 60;

        if ($hours > 0) {
            $hoursText = $hours . ' Hour' . ($hours > 1 ? 's' : '');
            if ($remainingMinutes > 0) {
                $hoursText .= ' ' . $remainingMinutes . ' Min';
            }
        } else {
            $hoursText = $minutes . ' Min';
        }

        // Get total modules and sessions count for this batch
        $totalModules = CourseModule::where('course_id', $batch->course_id)->count();
        $totalSessions = Schedule::where('batch_id', $batch->id)->count();

        // Prepare batch data
        $batchData = [
            'id' => $batch->id,
            'batch_name' => $batch->batch_name,
            'duration' => $durationText,
            'hours_per_day' => $hoursText,
            'progress' => $progress,
            'total_modules' => $totalModules,
            'total_sessions' => $totalSessions
        ];

        // Build clean session data with module, topics, and subtopics
        $sessionData = [
            'id' => $session->id,
            'date' => $session->date ? Carbon::parse($session->date)->format('d-M-Y') : null,
            'start_time' => $session->start_time ? Carbon::parse($session->start_time)->format('h:i A') : null,
            'end_time' => $session->end_time ? Carbon::parse($session->end_time)->format('h:i A') : null,
            'duration' => $session->duration,
            'status' => $session->status,
            'course' => [
                'id' => $session->course->id,
                'name' => $session->course->course_name
            ],
            'module' => [
                'id' => $session->module->id,
                'title' => $session->module->module_title,
                'duration' => $session->module->duration,
                'description' => $session->module->description,
                'topics' => $session->module->topics->map(function($topic) {
                    return [
                        'id' => $topic->id,
                        'title' => $topic->topic_title
                    ];
                })
            ]
        ];

        return response()->json([
            'status' => 200,
            'message' => 'Session data fetched successfully',
            'data' => [
                // 'batch' => $batchData,
                'session' => $sessionData
            ]
        ], 200);
    }


    public function getStaffTodaySchedules(Request $request)
    {
        $user = $request->user();

        $today = Carbon::today()->format('Y-m-d');

        // Get regular schedules for today
        $regularSchedules = Schedule::with([
            'batch:id,batch_name,start_date,end_date,start_time,end_time,capacity,batch_mode,trainer_id,course_id',
            'batch.trainer:id,staff_name',
            'batch.course:id,course_name',
            'module:id,module_title'
        ])
        ->whereHas('batch', function($query) use ($user) {
            $query->where('branch_id', $user->branch_id)
                ->where('trainer_id', $user->staff_id)
                ->where('status', 0);
        })
        ->where('date', $today)
        ->where('status', 1)
        ->orderBy('start_time', 'asc')
        ->get()
        ->map(function($schedule) {
            return $this->formatScheduleData($schedule, 'regular');
        });


        // Get extended batch schedules for today
        $extendedSchedules = ExtendedBatch::with([
            'batch:id,batch_name,start_date,end_date,start_time,end_time,capacity,batch_mode,trainer_id,course_id',
            'batch.trainer:id,staff_name',
            'batch.course:id,course_name',
            'schedule.module:id,module_title'
        ])
        ->whereHas('batch', function($query) use ($user) {
            $query->where('branch_id', $user->branch_id)
                ->where('trainer_id', $user->staff_id)
                ->where('status', 0);
        })
        ->where('date', $today)
        ->where('status', 1)
        ->orderBy('start_time', 'asc')
        ->get()
        ->map(function($extended) {
            return $this->formatExtendedScheduleData($extended);
        });

        // Merge both regular and extended schedules
        $allSchedules = $regularSchedules->concat($extendedSchedules)
            ->sortBy(function($item) {
                return $item['start_time'] ?? '00:00';
            })
            ->values();

        return response()->json([
            'status' => 200,
            'message' => 'Today\'s schedules fetched successfully',
            'data' => $allSchedules
        ], 200);
    }

    /**
     * Format regular schedule data
     */
    private function formatScheduleData($schedule, $type = 'regular')
    {
        $batch = $schedule->batch;

        if (!$batch) {
            return null;
        }

        // Calculate batch duration and progress
        $startDate = Carbon::parse($batch->start_date);
        $endDate = Carbon::parse($batch->end_date);
        $today = Carbon::today();

        if ($endDate->lt($startDate)) {
            $durationText = 'Invalid date';
            $progress = 0;
        } else {
            $months = round($startDate->floatDiffInMonths($endDate));
            $years = floor($months / 12);
            $remainingMonths = $months % 12;

            if ($years > 0) {
                $durationText = $years . ' Year' . ($years > 1 ? 's ' : ' ');
                if ($remainingMonths > 0) {
                    $durationText .= $remainingMonths . ' Month' . ($remainingMonths > 1 ? 's' : '');
                }
            } else {
                $durationText = $months . ' Month' . ($months > 1 ? 's' : '');
            }

            if ($today->lt($startDate)) {
                $progress = 0;
            } elseif ($today->gt($endDate)) {
                $progress = 100;
            } else {
                $totalDays = $startDate->diffInDays($endDate);
                $completedDays = $startDate->diffInDays($today);
                $progress = $totalDays > 0 ? round(($completedDays / $totalDays) * 100) : 0;
            }
        }

        // Hours calculation
        $startTime = Carbon::parse($batch->start_time);
        $endTime = Carbon::parse($batch->end_time);
        $minutes = $startTime->diffInMinutes($endTime);
        $hours = floor($minutes / 60);
        $remainingMinutes = $minutes % 60;

        if ($hours > 0) {
            $hoursText = $hours . ' Hour' . ($hours > 1 ? 's' : '');
            if ($remainingMinutes > 0) {
                $hoursText .= ' ' . $remainingMinutes . ' Min';
            }
        } else {
            $hoursText = $minutes . ' Min';
        }

        // Get student count for this batch
        $studentCount = Training::where('batch_id', $batch->id)
            ->where('status', 'Active')
            ->count();

        // Get total today sessions count for this batch
        $totalTodaySessions = Schedule::where('batch_id', $batch->id)
            ->where('date', Carbon::today()->format('Y-m-d'))
            ->count();

        $totalDays = Schedule::where('batch_id', $batch->id)->where('staff_id', $schedule->staff_id)
            ->count();
        $completeDays = Schedule::where('batch_id', $batch->id)->where('staff_id', $schedule->staff_id)
            ->where('status', 2)
            ->count();

        return [
            'id' => $batch->id,
            'batch_name' => $batch->batch_name ?? null,
            'course_name' => $batch->course ? $batch->course->course_name : null,
            'trainer_name' => $batch->trainer ? $batch->trainer->staff_name : null,
            'mode' => $batch->batch_mode ?? null,
            'start_date' => $batch->start_date ? Carbon::parse($batch->start_date)->format('d-M-Y') : null,
            'end_date' => $batch->end_date ? Carbon::parse($batch->end_date)->format('d-M-Y') : null,
            'start_time' => $schedule->start_time ? Carbon::parse($schedule->start_time)->format('h:i A') : null,
            'end_time' => $schedule->end_time ? Carbon::parse($schedule->end_time)->format('h:i A') : null,
            'capacity' => $batch->capacity ?? 0,
            'student_count' => $studentCount,
            'duration' => $durationText,
            'hours_per_day' => $hoursText,
            'progress' => $progress,
            'module_id' => $schedule->module_id,
            'schedule_id' => $schedule->id,
            'module_title' => $schedule->module ? $schedule->module->module_title : null,
            'total_today_sessions' => $totalTodaySessions,
            'total_days' => $totalDays,
            'complete_days' => $completeDays,
            'schedule_type' => $type, // 'regular'
            'is_extended' => false
        ];
    }

    /**
     * Format extended batch schedule data
     */
    private function formatExtendedScheduleData($extended)
    {
        $batch = $extended->batch;
        $originalSchedule = $extended->schedule;

        if (!$batch) {
            return null;
        }

        // Calculate batch duration and progress
        $startDate = Carbon::parse($batch->start_date);
        $endDate = Carbon::parse($batch->end_date);
        $today = Carbon::today();

        if ($endDate->lt($startDate)) {
            $durationText = 'Invalid date';
            $progress = 0;
        } else {
            $months = round($startDate->floatDiffInMonths($endDate));
            $years = floor($months / 12);
            $remainingMonths = $months % 12;

            if ($years > 0) {
                $durationText = $years . ' Year' . ($years > 1 ? 's ' : ' ');
                if ($remainingMonths > 0) {
                    $durationText .= $remainingMonths . ' Month' . ($remainingMonths > 1 ? 's' : '');
                }
            } else {
                $durationText = $months . ' Month' . ($months > 1 ? 's' : '');
            }

            if ($today->lt($startDate)) {
                $progress = 0;
            } elseif ($today->gt($endDate)) {
                $progress = 100;
            } else {
                $totalDays = $startDate->diffInDays($endDate);
                $completedDays = $startDate->diffInDays($today);
                $progress = $totalDays > 0 ? round(($completedDays / $totalDays) * 100) : 0;
            }
        }

        // Hours calculation
        $startTime = Carbon::parse($batch->start_time);
        $endTime = Carbon::parse($batch->end_time);
        $minutes = $startTime->diffInMinutes($endTime);
        $hours = floor($minutes / 60);
        $remainingMinutes = $minutes % 60;

        if ($hours > 0) {
            $hoursText = $hours . ' Hour' . ($hours > 1 ? 's' : '');
            if ($remainingMinutes > 0) {
                $hoursText .= ' ' . $remainingMinutes . ' Min';
            }
        } else {
            $hoursText = $minutes . ' Min';
        }

        // Get student count for this batch
        $studentCount = Training::where('batch_id', $batch->id)
            ->where('status', 'Active')
            ->count();

        // Get total today sessions count for this batch (including both regular and extended)
        $totalTodaySessions = Schedule::where('batch_id', $batch->id)
            ->where('date', Carbon::today()->format('Y-m-d'))
            ->count();
        $totalTodayExtendedSessions = ExtendedBatch::where('batch_id', $batch->id)
            ->where('date', Carbon::today()->format('Y-m-d'))
            ->where('status', 1)
            ->count();
        $totalTodayAllSessions = $totalTodaySessions + $totalTodayExtendedSessions;

        $totalDays = Schedule::where('batch_id', $batch->id)->where('staff_id', $batch->trainer_id)
            ->count();
        $completeDays = Schedule::where('batch_id', $batch->id)->where('staff_id', $batch->trainer_id)
            ->where('status', 2)
            ->count();

        return [
            'id' => $batch->id,
            'batch_name' => $batch->batch_name ?? null,
            'course_name' => $batch->course ? $batch->course->course_name : null,
            'trainer_name' => $batch->trainer ? $batch->trainer->staff_name : null,
            'mode' => $batch->batch_mode ?? null,
            'start_date' => $batch->start_date ? Carbon::parse($batch->start_date)->format('d-M-Y') : null,
            'end_date' => $batch->end_date ? Carbon::parse($batch->end_date)->format('d-M-Y') : null,
            'start_time' => $extended->start_time ? Carbon::parse($extended->start_time)->format('h:i A') : null,
            'end_time' => $extended->end_time ? Carbon::parse($extended->end_time)->format('h:i A') : null,
            'capacity' => $batch->capacity ?? 0,
            'student_count' => $studentCount,
            'duration' => $durationText,
            'hours_per_day' => $hoursText,
            'progress' => $progress,
            'module_id' => $originalSchedule ? $originalSchedule->module_id : null,
            'schedule_id' => $extended->schedule_id,
            'extended_batch_id' => $extended->id,
            'module_title' => $originalSchedule && $originalSchedule->module ? $originalSchedule->module->module_title : null,
            'original_date' => $originalSchedule ? Carbon::parse($originalSchedule->date)->format('d-M-Y') : null,
            'reason' => $extended->reason,
            'total_today_sessions' => $totalTodayAllSessions,
            'total_days' => $totalDays,
            'complete_days' => $completeDays,
            'schedule_type' => 'extended', // 'extended'
            'is_extended' => true
        ];
    }

    public function studentAttendaceList(Request $request)
    {
        $user = $request->user();

        $validator = Validator::make($request->all(), [
            'batch_id' => 'required|exists:batches,id',
            'schedule_type' => 'required|in:regular,extended',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $batchId = $request->batch_id;
        $scheduleType = $request->schedule_type;

        // Get batch details
        $batch = Batch::with([
            'modules:course_modules.id,module_title,course_id',
            'trainer:id,staff_name',
            'course:id,course_name',
        ])
        ->where('id', $batchId)
        ->where('trainer_id', $user->staff_id)
        ->where('status', 0)
        ->select([
            'id',
            'batch_name',
            'course_id',
            'trainer_id',
            'batch_mode',
            'start_date',
            'end_date',
            'start_time',
            'end_time',
            'capacity',
            'status',
            'branch_id',
        ])
        ->first();

        if (!$batch) {
            return response()->json([
                'status' => 404,
                'message' => 'Batch not found or you do not have access'
            ], 404);
        }

        // Get students based on schedule type
        $students = collect();
        $scheduleInfo = null;

        if ($scheduleType === 'regular') {
            // For regular schedule: get all active students in the batch
            $students = Training::with(['student:id,student_name,std_id,image'])
                ->where('batch_id', $batch->id)
                ->where('status', 'Active')
                ->get()
                ->map(function ($item) {
                    return [
                        'id' => $item->student->id,
                        'student_name' => $item->student->student_name,
                        'std_id' => $item->student->std_id,
                        'avatar' => $item->student->profile_image_url,
                        'attendance' => 'present', // pending, present, absent
                    ];
                });

            // Get schedule info if schedule_id provided
            if ($request->has('schedule_id')) {
                $schedule = Schedule::find($request->schedule_id);
                if ($schedule) {
                    $scheduleInfo = [
                        'id' => $schedule->id,
                        'date' => $schedule->date ? Carbon::parse($schedule->date)->format('d-M-Y') : null,
                        'start_time' => $schedule->start_time ? Carbon::parse($schedule->start_time)->format('h:i A') : null,
                        'end_time' => $schedule->end_time ? Carbon::parse($schedule->end_time)->format('h:i A') : null,
                        'module_title' => $schedule->module ? $schedule->module->module_title : null,
                        'is_extended' => false
                    ];
                }
            }
        }
        else {
            // For extended schedule: get students from extended_batch table


            $extendedBatch = ExtendedBatch::with([
                'student:id,student_name,std_id,image',
                'schedule.module:id,module_title'
            ])
            ->where('batch_id', $batch->id)
            ->where('staff_id', $user->staff_id)
            ->first();

            if (!$extendedBatch) {
                return response()->json([
                    'status' => 404,
                    'message' => 'Extended batch not found'
                ], 404);
            }

            // For extended batch, we get the specific student(s) who need the makeup class
            // Usually extended batch is created for a specific student
            $students = collect([[
                'id' => $extendedBatch->student->id,
                'student_name' => $extendedBatch->student->student_name,
                'std_id' => $extendedBatch->student->std_id,
                'avatar' => $extendedBatch->student->profile_image_url,
                'attendance' => 'present',
            ]]);

            $scheduleInfo = [
                'id' => $extendedBatch->schedule_id,
                'extended_batch_id' => $extendedBatch->id,
                'original_date' => $extendedBatch->schedule ? Carbon::parse($extendedBatch->schedule->date)->format('d-M-Y') : null,
                'extended_date' => $extendedBatch->date ? Carbon::parse($extendedBatch->date)->format('d-M-Y') : null,
                'start_time' => $extendedBatch->start_time ? Carbon::parse($extendedBatch->start_time)->format('h:i A') : null,
                'end_time' => $extendedBatch->end_time ? Carbon::parse($extendedBatch->end_time)->format('h:i A') : null,
                'module_title' => $extendedBatch->schedule && $extendedBatch->schedule->module ? $extendedBatch->schedule->module->module_title : null,
                'reason' => $extendedBatch->reason,
                'is_extended' => true
            ];
        }

        // Get existing attendance records for today's date
        $today = Carbon::today()->format('Y-m-d');
        $existingAttendance = StudentAttendance::where('schedule_id', $request->schedule_id)
            ->where('date', $today)
            ->get()
            ->keyBy('student_id');

        // Merge attendance status
        $students = $students->map(function($student) use ($existingAttendance) {
            if ($existingAttendance->has($student['id'])) {
                $attendance = $existingAttendance->get($student['id']);
                $student['attendance_status'] = $attendance->status; // present, absent
                $student['attendance_id'] = $attendance->id;
            }
            return $student;
        });

        // Calculate batch duration and progress
        $startDate = Carbon::parse($batch->start_date);
        $endDate = Carbon::parse($batch->end_date);
        $today = Carbon::today();

        if ($endDate->lt($startDate)) {
            $durationText = 'Invalid date';
            $progress = 0;
        } else {
            $months = round($startDate->floatDiffInMonths($endDate));
            $years = floor($months / 12);
            $remainingMonths = $months % 12;

            if ($years > 0) {
                $durationText = $years . ' Year' . ($years > 1 ? 's ' : ' ');
                if ($remainingMonths > 0) {
                    $durationText .= $remainingMonths . ' Month' . ($remainingMonths > 1 ? 's' : '');
                }
            } else {
                $durationText = $months . ' Month' . ($months > 1 ? 's' : '');
            }

            if ($today->lt($startDate)) {
                $progress = 0;
            } elseif ($today->gt($endDate)) {
                $progress = 100;
            } else {
                $totalDays = $startDate->diffInDays($endDate);
                $completedDays = $startDate->diffInDays($today);
                $progress = $totalDays > 0 ? round(($completedDays / $totalDays) * 100) : 0;
            }
        }

        // Hours calculation
        $startTime = Carbon::parse($batch->start_time);
        $endTime = Carbon::parse($batch->end_time);
        $minutes = $startTime->diffInMinutes($endTime);
        $hours = floor($minutes / 60);
        $remainingMinutes = $minutes % 60;

        if ($hours > 0) {
            $hoursText = $hours . ' Hour' . ($hours > 1 ? 's' : '');
            if ($remainingMinutes > 0) {
                $hoursText .= ' ' . $remainingMinutes . ' Min';
            }
        } else {
            $hoursText = $minutes . ' Min';
        }

        $studentCount = Training::where('batch_id', $batch->id)
            ->where('status', 'Active')
            ->count();

        $totalDays = Schedule::where('batch_id', $batch->id)->where('staff_id', $user->staff_id)->count();
        $completeDays = Schedule::where('batch_id', $batch->id)->where('staff_id', $user->staff_id)
            ->where('status', 2)
            ->count();

        // Prepare batch data
        $batchData = [
            'id' => $batch->id,
            'batch_name' => $batch->batch_name,
            'course' => [
                'id' => $batch->course->id,
                'name' => $batch->course->course_name
            ],
            'trainer' => [
                'id' => $batch->trainer->id,
                'name' => $batch->trainer->staff_name
            ],
            'duration' => $durationText,
            'start_date' => Carbon::parse($batch->start_date)->format('d-M-Y'),
            'end_date' => Carbon::parse($batch->end_date)->format('d-M-Y'),
            'student_count' => $studentCount,
            'hours_per_day' => $hoursText,
            'progress' => $progress,
            'total_days' => $totalDays,
            'complete_days' => $completeDays,
            'schedule_id' => $request->schedule_id,
            'schedule_type' => $scheduleType,
            'schedule_info' => $scheduleInfo
        ];

        return response()->json([
            'status' => 200,
            'message' => 'Student attendance data fetched successfully',
            'data' => [
                'batch' => $batchData,
                'students' => $students,
            ]
        ], 200);
    }

     public function studentAttendance(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'schedule_id' => 'required|exists:schedules,id',
            'batch_id' => 'required|exists:batches,id',
            'date' => 'required|date|before_or_equal:today',
            'schedule_type' => 'required|in:regular,extended',
            'attendance_data' => 'required|array|min:1',
            'attendance_data.*.student_id' => 'required|exists:students,id',
            'attendance_data.*.attendance' => 'required|in:present,absent,late,excused',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            DB::beginTransaction();

            $user = $request->user();
            $branchId = $user->branch_id ?? 1;
            $scheduleType = $request->schedule_type;

            $batch = Batch::find($request->batch_id);

            if (!$batch) {
                return response()->json([
                    'status' => 404,
                    'message' => 'Batch not found'
                ], 404);
            }

            $attendanceRecords = [];
            $studentIds = [];

            foreach ($request->attendance_data as $data) {
                $attendance = StudentAttendance::updateOrCreate(
                    [
                        'student_id' => $data['student_id'],
                        'date' => $request->date,
                        'schedule_id' => $request->schedule_id,
                    ],
                    [
                        'branch_id' => $branchId,
                        'batch_id' => $request->batch_id,
                        'attendance' => $data['attendance'],
                        'created_by' => $user->staff_id,
                        'updated_by' => $user->staff_id,
                    ]
                );

                $attendanceRecords[] = $attendance;
                $studentIds[] = $data['student_id'];
            }

            // Handle schedule status update based on schedule type
            $scheduleStatusMessage = '';

            if ($scheduleType === 'regular') {
                // For regular schedule: update schedule status to completed
                $schedule = Schedule::where('id', $request->schedule_id)
                    ->where('batch_id', $request->batch_id)
                    ->first();

                if ($schedule) {
                    $schedule->update([
                        'status' => 2, // Completed
                        'updated_by' => $user->staff_id
                    ]);
                    $scheduleStatusMessage = 'Schedule marked as completed';
                }
            }
            else {
                // For extended schedule: update extended batch status to completed
                // Find the extended batch record
                $extendedBatch = ExtendedBatch::where('schedule_id', $request->schedule_id)
                    ->where('batch_id', $request->batch_id)
                    ->where('staff_id', $user->staff_id)
                    ->first();

                if ($extendedBatch) {
                    $extendedBatch->update([
                        'status' => 2, // Completed
                        'updated_by' => $user->staff_id
                    ]);
                    $scheduleStatusMessage = 'Extended batch marked as completed';
                }
            }

            // ============================
            //  Notifications (Optimized)
            // ============================

            // 🔹 Student Notification (Bulk loop AFTER DB ops)
            foreach ($studentIds as $studentId) {
                $this->sendNotification(
                    $branchId,
                    $studentId,
                    "Student App",
                    "Attendance Recorded",
                    "Your attendance for {$batch->batch_name} on " . Carbon::parse($request->date)->format('d-M-Y') . " has been marked.",
                    $user->staff_id
                );
            }

            $course = Course::find($batch->course_id);
            $leaveLimit = $course->leave_limit ?? 0;

            foreach ($studentIds as $studentId) {

                // Count total absents (you can adjust logic if needed)
                $absentCount = StudentAttendance::where('student_id', $studentId)
                    ->where('batch_id', $request->batch_id)
                    ->whereIn('attendance', ['absent'])
                    ->count();

                //  Check if attendance is low
                if ($absentCount >= $leaveLimit) {

                    $this->sendNotification(
                        $branchId,
                        $studentId,
                        "Student App",
                        "Attendance Low",
                        "Your attendance is below the required limit for {$batch->batch_name}. Please improve your attendance.",
                        $user->staff_id
                    );
                }
            }

            // Staff Notification
            $this->sendNotification(
                $branchId,
                $user->staff_id,
                "Staff App",
                $scheduleType === 'regular' ? "Schedule Completed" : "Extended Batch Completed",
                "Batch: {$batch->batch_name} - {$scheduleStatusMessage}",
                $user->staff_id
            );

            DB::commit();

            return response()->json([
                'status' => 200,
                'message' => 'Attendance marked successfully',
                'data' => [
                    'total_records' => count($attendanceRecords),
                    'attendance' => $attendanceRecords,
                    'schedule_type' => $scheduleType,
                    'schedule_status' => $scheduleType === 'regular' ? 'completed' : 'extended_completed',
                ]
            ], 200);

        } catch (\Exception $e) {
            DB::rollBack();

            return response()->json([
                'status' => 500,
                'message' => 'Failed to mark attendance',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function dashboardProduction(Request $request)
    {
        $user = $request->user();

        // =========================
        // DATE FILTERS
        // =========================
        $startOfMonth = Carbon::now()->startOfMonth();
        $endOfMonth = Carbon::now()->endOfMonth();

        $today = Carbon::today()->format('Y-m-d');

        // Calculate attendance percentage for the trainer
        $totalWorkingDays = 30; // Example value - should be configurable
        $presentDays = StaffAttendance::where('staff_id', $user->staff_id)
            ->whereBetween('date', [$startOfMonth, $endOfMonth])
            ->where('attendance', 1)
            ->count();

        $attendancePercentage = $totalWorkingDays > 0 ? round(($presentDays / $totalWorkingDays) * 100) : 0;

        // Get active student count for trainer's batches (batches that haven't ended)
        $studentCount = Training::with('batch')
            ->whereHas('batch', function ($query) use ($today, $user) {
                $query->whereDate('end_date', '>=', $today)
                    ->where('trainer_id', $user->staff_id)
                    ->where('status', 0);
            })
            ->count();

        // Get average student feedback rating for the month
        $avgFeedback = StudentFeedback::where('staff_id', $user->staff_id)
            ->whereMonth('created_at', Carbon::now()->month)
            ->avg('rating') ?? 0;

        // ========== REGULAR SCHEDULES for today ==========
        $regularSchedules = Schedule::with([
            'batch:id,batch_name,start_date,end_date,start_time,end_time,capacity,batch_mode,trainer_id,course_id',
            'batch.trainer:id,staff_name',
            'batch.course:id,course_name',
            'module:id,module_title'
        ])
        ->whereHas('batch', function($query) use ($user) {
            $query->where('branch_id', $user->branch_id)
                ->where('trainer_id', $user->staff_id)
                ->where('status', 0);
        })
        ->where('date', $today)
        ->where('status', 1) // Active schedules
        ->orderBy('start_time', 'asc')
        ->get()
        ->map(function($schedule) {
            return $this->formatScheduleForDashboard($schedule, 'regular');
        })
        ->filter();

        // ========== EXTENDED BATCHES for today ==========
        $extendedSchedules = ExtendedBatch::with([
            'batch:id,batch_name,start_date,end_date,start_time,end_time,capacity,batch_mode,trainer_id,course_id',
            'batch.trainer:id,staff_name',
            'batch.course:id,course_name',
            'schedule.module:id,module_title'
        ])
        ->whereHas('batch', function($query) use ($user) {
            $query->where('branch_id', $user->branch_id)
                ->where('trainer_id', $user->staff_id)
                ->where('status', 0);
        })
        ->where('date', $today)
        ->where('status', 1) // Active extended batches
        ->orderBy('start_time', 'asc')
        ->get()
        ->map(function($extended) {
            return $this->formatExtendedForDashboard($extended, 'extended');
        })
        ->filter();

        // Merge both regular and extended schedules
        $allSchedules = $regularSchedules->concat($extendedSchedules)
            ->sortBy(function($item) {
                return $item['start_time'] ?? '00:00';
            })
            ->values();

        // Prepare details array
        $details = [
            [
                'total_students' => $studentCount,
                'attendace_percentage' => $attendancePercentage,
                'avg_feedback' => round($avgFeedback, 1)
            ]
        ];

        return response()->json([
            'status' => 200,
            'message' => 'Dashboard data fetched successfully',
            'data' => [
                'details' => $details,
                'today_sessions' => $allSchedules
            ]
        ], 200);
    }

    /**
     * Format regular schedule for dashboard
     */
    private function formatScheduleForDashboard($schedule, $type = 'regular')
    {
        $batch = $schedule->batch;

        if (!$batch) {
            return null;
        }

        $today = Carbon::today();
        $startDate = Carbon::parse($batch->start_date);
        $endDate = Carbon::parse($batch->end_date);

        // Determine session status
        $scheduleDate = Carbon::parse($schedule->date);
        $sessionStatus = 'pending';
        if ($scheduleDate->lt($today)) {
            $sessionStatus = 'completed';
        } elseif ($scheduleDate->eq($today)) {
            $sessionStatus = 'ongoing';
        }

        // Calculate batch duration
        if ($endDate->lt($startDate)) {
            $durationText = 'Invalid date';
            $progress = 0;
        } else {
            $months = round($startDate->floatDiffInMonths($endDate));
            $years = floor($months / 12);
            $remainingMonths = $months % 12;

            if ($years > 0) {
                $durationText = $years . ' Year' . ($years > 1 ? 's ' : ' ');
                if ($remainingMonths > 0) {
                    $durationText .= $remainingMonths . ' Month' . ($remainingMonths > 1 ? 's' : '');
                }
            } else {
                $durationText = $months . ' Month' . ($months > 1 ? 's' : '');
            }

            // Progress %
            if ($today->lt($startDate)) {
                $progress = 0;
            } elseif ($today->gt($endDate)) {
                $progress = 100;
            } else {
                $totalDays = $startDate->diffInDays($endDate);
                $completedDays = $startDate->diffInDays($today);
                $progress = $totalDays > 0 ? round(($completedDays / $totalDays) * 100) : 0;
            }
        }

        // Hours calculation
        $startTime = Carbon::parse($batch->start_time);
        $endTime = Carbon::parse($batch->end_time);
        $minutes = $startTime->diffInMinutes($endTime);
        $hours = floor($minutes / 60);
        $remainingMinutes = $minutes % 60;

        if ($hours > 0) {
            $hoursText = $hours . ' Hour' . ($hours > 1 ? 's' : '');
            if ($remainingMinutes > 0) {
                $hoursText .= ' ' . $remainingMinutes . ' Min';
            }
        } else {
            $hoursText = $minutes . ' Min';
        }

        // Get student count for this batch
        $studentCount = Training::where('batch_id', $batch->id)
            ->where('status', 'Active')
            ->count();

        // Get total today sessions count for this batch
        $totalTodaySessions = Schedule::where('batch_id', $batch->id)
            ->where('date', Carbon::today()->format('Y-m-d'))
            ->count();

        return [
            'id' => $batch->id,
            'batch_name' => $batch->batch_name ?? null,
            'course_name' => $batch->course ? $batch->course->course_name : null,
            'trainer_name' => $batch->trainer ? $batch->trainer->staff_name : null,
            'mode' => $batch->batch_mode ?? null,
            'start_date' => $batch->start_date ? Carbon::parse($batch->start_date)->format('d-M-Y') : null,
            'end_date' => $batch->end_date ? Carbon::parse($batch->end_date)->format('d-M-Y') : null,
            'start_time' => $schedule->start_time ? Carbon::parse($schedule->start_time)->format('h:i A') : null,
            'end_time' => $schedule->end_time ? Carbon::parse($schedule->end_time)->format('h:i A') : null,
            'status' => $sessionStatus,
            'capacity' => $batch->capacity ?? 0,
            'student_count' => $studentCount,
            'duration' => $durationText,
            'hours_per_day' => $hoursText,
            'progress' => $progress,
            'module_id' => $schedule->module_id,
            'schedule_id' => $schedule->id,
            'module_title' => $schedule->module ? $schedule->module->module_title : null,
            'total_today_sessions' => $totalTodaySessions,
            'schedule_type' => $type,
            'is_extended' => false
        ];
    }

    /**
     * Format extended batch for dashboard
     */
    private function formatExtendedForDashboard($extended, $type = 'extended')
    {
        $batch = $extended->batch;
        $originalSchedule = $extended->schedule;

        if (!$batch) {
            return null;
        }

        $today = Carbon::today();
        $startDate = Carbon::parse($batch->start_date);
        $endDate = Carbon::parse($batch->end_date);

        // Determine session status for extended batch
        $extendedDate = Carbon::parse($extended->date);
        $sessionStatus = 'pending';
        if ($extendedDate->lt($today)) {
            $sessionStatus = 'completed';
        } elseif ($extendedDate->eq($today)) {
            $sessionStatus = 'ongoing';
        }

        // Calculate batch duration
        if ($endDate->lt($startDate)) {
            $durationText = 'Invalid date';
            $progress = 0;
        } else {
            $months = round($startDate->floatDiffInMonths($endDate));
            $years = floor($months / 12);
            $remainingMonths = $months % 12;

            if ($years > 0) {
                $durationText = $years . ' Year' . ($years > 1 ? 's ' : ' ');
                if ($remainingMonths > 0) {
                    $durationText .= $remainingMonths . ' Month' . ($remainingMonths > 1 ? 's' : '');
                }
            } else {
                $durationText = $months . ' Month' . ($months > 1 ? 's' : '');
            }

            // Progress %
            if ($today->lt($startDate)) {
                $progress = 0;
            } elseif ($today->gt($endDate)) {
                $progress = 100;
            } else {
                $totalDays = $startDate->diffInDays($endDate);
                $completedDays = $startDate->diffInDays($today);
                $progress = $totalDays > 0 ? round(($completedDays / $totalDays) * 100) : 0;
            }
        }

        // Hours calculation
        $startTime = Carbon::parse($batch->start_time);
        $endTime = Carbon::parse($batch->end_time);
        $minutes = $startTime->diffInMinutes($endTime);
        $hours = floor($minutes / 60);
        $remainingMinutes = $minutes % 60;

        if ($hours > 0) {
            $hoursText = $hours . ' Hour' . ($hours > 1 ? 's' : '');
            if ($remainingMinutes > 0) {
                $hoursText .= ' ' . $remainingMinutes . ' Min';
            }
        } else {
            $hoursText = $minutes . ' Min';
        }

        // Get student count for this batch
        $studentCount = Training::where('batch_id', $batch->id)
            ->where('status', 'Active')
            ->count();

        // Get total today sessions count for this batch (including both regular and extended)
        $totalTodayRegular = Schedule::where('batch_id', $batch->id)
            ->where('date', Carbon::today()->format('Y-m-d'))
            ->count();
        $totalTodayExtended = ExtendedBatch::where('batch_id', $batch->id)
            ->where('date', Carbon::today()->format('Y-m-d'))
            ->where('status', 1)
            ->count();
        $totalTodaySessions = $totalTodayRegular + $totalTodayExtended;

        return [
            'id' => $batch->id,
            'batch_name' => $batch->batch_name ?? null,
            'course_name' => $batch->course ? $batch->course->course_name : null,
            'trainer_name' => $batch->trainer ? $batch->trainer->staff_name : null,
            'mode' => $batch->batch_mode ?? null,
            'start_date' => $batch->start_date ? Carbon::parse($batch->start_date)->format('d-M-Y') : null,
            'end_date' => $batch->end_date ? Carbon::parse($batch->end_date)->format('d-M-Y') : null,
            'start_time' => $extended->start_time ? Carbon::parse($extended->start_time)->format('h:i A') : null,
            'end_time' => $extended->end_time ? Carbon::parse($extended->end_time)->format('h:i A') : null,
            'status' => $sessionStatus,
            'capacity' => $batch->capacity ?? 0,
            'student_count' => $studentCount,
            'duration' => $durationText,
            'hours_per_day' => $hoursText,
            'progress' => $progress,
            'module_id' => $originalSchedule ? $originalSchedule->module_id : null,
            'schedule_id' => $extended->schedule_id,
            'module_title' => $originalSchedule && $originalSchedule->module ? $originalSchedule->module->module_title : null,
            'total_today_sessions' => $totalTodaySessions,
            'schedule_type' => $type,
            'is_extended' => true,
            'original_date' => $originalSchedule ? Carbon::parse($originalSchedule->date)->format('d-M-Y') : null,
            'reason' => $extended->reason
        ];
    }


    // tickets
     public function createTicket(Request $request)
    {
        $user = $request->user();

        $validator = Validator::make($request->all(), [
            'ticket_name' => 'required|string|max:255',
            'type' => 'required',
            'asset_id' => 'nullable|exists:assets,id',
            'staff_id' => 'nullable|exists:staffs,id',
            'reason' => 'required|string|min:10|max:1000',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        // Ensure either asset_id or staff_id is provided based on type
        if ($request->type === 'damaged_assets' && !$request->asset_id) {
            return response()->json([
                'status' => 422,
                'message' => 'Asset ID is required for damaged assets type'
            ], 422);
        }

        if ($request->type === 'staff' && !$request->staff_id) {
            return response()->json([
                'status' => 422,
                'message' => 'Staff ID is required for staff type'
            ], 422);
        }

        $ticket = Ticket::create([
            'branch_id' => $user->branch_id,
            'type' => $request->type,
            'asset_id' => $request->asset_id,
            'staff_id' => $request->staff_id,
            'ticket_name' => $request->ticket_name,
            'reason' => $request->reason,
            'created_by' => $user->staff_id,
            'created_at' => now()
        ]);

        $this->sendNotification(
            $user->branch_id,
            $user->staff_id,
            "Staff App",
            "Ticket Raised successfully",
            "Ticket Raised: {$request->ticket_name}",
            $user->staff_id
        );

        return response()->json([
            'status' => 200,
            'message' => 'Ticket created successfully',
            'data' => [
                'id' => $ticket->id,
                'ticket_name' => $ticket->ticket_name,
                'status' => 'Raised'
            ]
        ], 200);
    }

    public function listTickets(Request $request)
    {
        $user = $request->user();

        $query = Ticket::where('branch_id', $user->branch_id)->where('created_by',  $user->staff_id)
            ->with(['assignedToStaff', 'staff','asset']); // Add relationships if needed

        // Apply search filter
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('ticket_name', 'like', "%{$search}%")
                ->orWhere('reason', 'like', "%{$search}%")
                ->orWhere('type', 'like', "%{$search}%");
            });
        }

        // Filter by status (convert string status to integer)
        if ($request->filled('status')) {

            $statusMap = [
                'Raised' => 0,
                'Assigned' => 1,
                'Inprogress' => 3,
                'Resolved' => 4
            ];

            $statusInput = $request->status;

            // If numeric → use directly
            if (is_numeric($statusInput)) {
                $query->where('status', (int) $statusInput);
            }
            // If string → map it
            elseif (isset($statusMap[$statusInput])) {
                $query->where('status', $statusMap[$statusInput]);
            }
        }



        // PAGINATION
        $perPage = $request->per_page ?? 25;

        // Validate per_page to prevent abuse
        $perPage = min(max($perPage, 1), 100); // Between 1 and 100

        $tickets = $query
            ->orderBy('created_at', 'desc')
            ->paginate($perPage);

        $statusCounts = Ticket::where('branch_id', $user->branch_id)
            ->where('created_by', $user->staff_id)
            ->selectRaw('status, COUNT(*) as count')
            ->groupBy('status')
            ->pluck('count', 'status');
        $dashboard = [
            'total' => array_sum($statusCounts->toArray()),

            'raised' => $statusCounts[0] ?? 0,
            'assigned' => $statusCounts[1] ?? 0,
            'inprogress' => $statusCounts[3] ?? 0,
            'resolved' => $statusCounts[4] ?? 0,
        ];

        // Transform the data to match frontend expectations
        // Fix: Convert items array to collection using collect()
       $transformedItems = collect($tickets->items())->map(function($ticket) {
            return [
                'id' => $ticket->id,
                'ticket_name' => $ticket->ticket_name ?? '',
                'ticket' => $ticket->ticket_name ?? '',
                'type' => $ticket->type ?? '',
                'reason' => $ticket->reason ?? '',
                'status' => $this->getStatusString($ticket->status) ?? '',

                'assigned_to' => $ticket->assigned_to
                    ? (optional($ticket->assignedToStaff)->staff_name ?? '')
                    : '',

                'staff_pic' => $ticket->assigned_to
                    ? (optional($ticket->assignedToStaff)->staff_pic ?? '')
                    : '',

                'created_by' => optional($ticket->createdByStaff)->name ?? '',

                'created_at' => $ticket->created_at
                    ? $ticket->created_at->toDateString()
                    : '',

                'date' => $ticket->created_at
                    ? $ticket->created_at->toDateString()
                    : '',

                'asset' => $ticket->asset_id
                    ? 'Asset #' . $ticket->asset_id
                    : '',

                'staff_name' => $ticket->staff_id
                    ? (optional($ticket->staff)->staff_name ?? '')
                    : '',

                'asset_name' => $ticket->asset_id
                    ? (optional($ticket->asset)->asset_name ?? '')
                    : '',
            ];
        });

        return response()->json([
            'status' => 200,
            'message' => 'Tickets list retrieved successfully',
            'data' => [
                'dashboard' => $dashboard,
                'current_page' => $tickets->currentPage(),
                'last_page' => $tickets->lastPage(),
                'per_page' => $tickets->perPage(),
                'total' => $tickets->total(),
                'next_page_url' => $tickets->nextPageUrl(),
                'prev_page_url' => $tickets->previousPageUrl(),
                'items' => $transformedItems
            ]
        ], 200);
    }

        // Helper method to convert status integer to string
    private function getStatusString($status)
    {
        $statusMap = [
            0 => 'Raised',
            1 => 'Assigned',
            2 => 'Deleted',
            3 => 'Inprogress',
            4 => 'Resolved'
        ];

        return $statusMap[$status] ?? 'Unknown';
    }

     public function ticketsResolved(Request $request)
    {
        $user = $request->user();

        $ticket = Ticket::where('id', $request->ticket_id)
            ->where('created_by', $user->branch_id)
            ->first();

        if (!$ticket) {
            return response()->json([
                'status' => 404,
                'message' => 'Ticket not found'
            ], 404);
        }

        $ticket->status = 4; // Resolved
        $ticket->updated_by = $user->staff_id; // Resolved
        $ticket->save();

        return response()->json([
            'status' => 200,
            'message' => 'Ticket marked as resolved successfully'
        ]);
    }

      public function assetList(Request $request)
    {
        $user = $request->user();

        $departments = Asset::where('status', 0)
            ->select('id', 'asset_name')
            ->get();

        if ($departments->isEmpty()) {
            return response()->json([
                'status' => 200,
                'message' => 'No assets found',
                'data' => []
            ], 200);
        }

        return response()->json([
            'status' => 200,
            'message' => 'Assets list retrieved successfully',
            'data' => $departments
        ], 200);
    }

     public function assignmentList(Request $request)
    {
        try {
            $user = $request->user();
            $batch_id = $request->batch_id;

            $perPage = $request->get('per_page', 10); // default 10
            $page = $request->get('page', 1);

            $assignments = StudentAssignment::with([
                    'student',
                    'branch',
                    'creator:id,staff_name',
                ])
                ->where('batch_id', $batch_id)
                ->orderBy('created_at', 'desc')
                ->paginate($perPage, ['*'], 'page', $page);



            $data = collect($assignments->items())->map(function ($item) {

                //  Decode files safely
                $files = is_string($item->files)
                    ? json_decode($item->files, true)
                    : $item->files;

                $submissionFiles = is_string($item->submission_files)
                    ? json_decode($item->submission_files, true)
                    : $item->submission_files;

                return [
                    'id' => $item->id,
                    'student_id' => $item->student_id,
                    'branch_id' => $item->branch_id,
                    'type' => $item->type,
                    'status' => $item->status,
                    'status_text' => $item->status_text,
                    'status_color' => $item->status_badge_color,

                    'title' => $item->title,
                    'description' => $item->description ?? "",

                    'due_date' => $item->due_date
                        ? \Carbon\Carbon::parse($item->due_date)->format('d M Y')
                        : \Carbon\Carbon::parse($item->created_at)->format('d M Y'),

                    'submitted_at' => $item->submitted_at ? \Carbon\Carbon::parse($item->submitted_at)->format('d M Y')
                        : "",

                    //  Assignment Files
                    'files' => collect($files ?? [])->map(function ($file) {
                        return [
                            'name' => $file['name'] ?? basename($file['path'] ?? ''),
                            'url' => isset($file['path']) ? asset('storage/' . $file['path']) : '',
                        ];
                    })->values(),

                    //  Submission Files
                    'submission_files' => collect($submissionFiles ?? [])->map(function ($file) {
                        return [
                            'name' => $file['name'] ?? basename($file['path'] ?? ''),
                            'url' => isset($file['path']) ? asset('storage/' . $file['path']) : '',
                        ];
                    })->values(),

                    'student_name' => $item->student->student_name ?? "",
                    'feedback' => $item->feedback ?? "",
                    'score' => $item->score ?? "",
                    'staff_name' => optional($item->creator)->staff_name ?? "", //  safer
                    'branch_name' => $item->branch->branch_name ?? "",
                ];
            });

            return response()->json([
                'status' => 200,
                'data' => $data,

                'pagination' => [
                    'current_page' => $assignments->currentPage(),
                    'last_page' => $assignments->lastPage(),
                    'per_page' => $assignments->perPage(),
                    'total' => $assignments->total(),
                    'has_more' => $assignments->hasMorePages(),
                ]

            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to fetch assignments',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function assignmentVerify(Request $request)
    {
        try {
            $validator = Validator::make($request->all(), [
                'student_id' => 'required|exists:students,id',
                'batch_id' => 'required|exists:batches,id',
                'status' => 'required|in:verified,rejected',
                'feedback' => 'nullable|string',
                'score' => 'nullable|string'
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => false,
                    'message' => 'Validation failed',
                    'errors' => $validator->errors()
                ], 422);
            }

            //  Find assignment
            $assignment = StudentAssignment::where('student_id', $request->student_id)
                ->where('batch_id', $request->batch_id)
                ->latest() // latest assignment (important if multiple)
                ->first();

            if (!$assignment) {
                return response()->json([
                    'status' => 404,
                    'message' => 'Assignment not found'
                ], 404);
            }

            //  Optional: only allow verify if submitted
            if ($assignment->status !== StudentAssignment::STATUS_SUBMITTED) {
                return response()->json([
                    'status' => 400,
                    'message' => 'Assignment not submitted yet'
                ], 400);
            }

            //  Update
            $assignment->update([
                'status' => $request->status,
                'feedback' => $request->feedback,
                'score' => $request->score,
                'updated_by' => auth()->user()->staff_id
            ]);

            return response()->json([
                'status' => 200,
                'message' => 'Assignment ' . $request->status . ' successfully',
                'data' => [
                    'student_id' => $assignment->student_id,
                    'batch_id' => $assignment->batch_id,
                    'status' => $assignment->status,
                    'status_text' => $assignment->status_text,
                    'status_color' => $assignment->status_badge_color,
                ]
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 500,
                'message' => 'Failed to verify assignment',
                'error' => $e->getMessage()
            ], 500);
        }
    }


    //  public function createAssignment(Request $request)
    // {
    //     try {
    //         $validator = Validator::make($request->all(), [
    //             'batch_id' => 'required|exists:batches,id',
    //             'type' => 'required|in:test,project',
    //             'title' => 'required|string|max:255',
    //             'description' => 'nullable|string',
    //             'due_date' => 'nullable|date|after_or_equal:today',

    //             //  base64 multiple files
    //             'files' => 'nullable|array',
    //             'files.*.file' => 'required_with:files|string',
    //             'files.*.name' => 'nullable|string'
    //         ]);

    //         if ($validator->fails()) {
    //             return response()->json([
    //                 'status' => 422,
    //                 'message' => 'Validation failed',
    //                 'errors' => $validator->errors()
    //             ], 422);
    //         }

    //         $batchId = $request->batch_id;
    //         $user = $request->user();
    //         //  Get all students in batch
    //         $students = Training::where('batch_id', $batchId)
    //             ->where('status', 'active')
    //             ->pluck('student_id');

    //         if ($students->isEmpty()) {
    //             return response()->json([
    //                 'status' => 404,
    //                 'message' => 'No students found in this batch'
    //             ], 404);
    //         }

    //         // ============================
    //         //  HANDLE BASE64 FILES ONCE
    //         // ============================
    //         $uploadedFiles = [];

    //         foreach ($request->input('files', []) as $index => $file) {

    //             if (empty($file['file'])) continue;

    //             $base64 = $file['file'];

    //             if (!preg_match('/^data:(.*);base64,(.*)$/', $base64, $matches)) {
    //                 continue;
    //             }

    //             $mime = $matches[1];
    //             $base64Data = $matches[2];

    //             $fileData = base64_decode($base64Data);
    //             if ($fileData === false) continue;

    //             // limit 10MB
    //             if (strlen($fileData) > 10 * 1024 * 1024) continue;

    //             $extension = explode('/', $mime)[1] ?? 'bin';

    //             $fileName = time() . '_' . Str::random(8) . '_' . $index . '.' . $extension;

    //             $filePath = 'assignments/file/' . $user->staff_id . '/' . $fileName;

    //             Storage::disk('public')->put($filePath, $fileData);

    //             $uploadedFiles[] = [
    //                 'name' => $file['name'] ?? $fileName,
    //                 'path' => $filePath,
    //                 'size' => strlen($fileData),
    //                 'mime_type' => $mime,
    //             ];
    //         }

    //         // ============================
    //         //  CREATE FOR EACH STUDENT
    //         // ============================
    //         $assignments = [];

    //         foreach ($students as $studentId) {

    //             $data = [
    //                 'student_id' => $studentId,
    //                 'branch_id' => auth()->user()->branch_id ?? null,
    //                 'batch_id' => $batchId,
    //                 'type' => $request->type,
    //                 'title' => $request->title,
    //                 'description' => $request->description,
    //                 'due_date' => $request->due_date,
    //                 'status' => StudentAssignment::STATUS_ASSIGNED,
    //                 'created_by' => auth()->user()->staff_id,

    //                 //  same files for all students
    //                 'files' => $uploadedFiles
    //             ];

    //             $assignments[] = StudentAssignment::create($data);

    //             // Send notification to each student individually
    //             $this->sendNotification(
    //                 auth()->user()->branch_id,
    //                 $studentId,  // Send to student, not staff
    //                 "Student App",
    //                 "New Assignment",
    //                 "You have a new assignment: " . $request->title,
    //                 auth()->user()->staff_id
    //             );
    //         }

    //         // Also send notification to staff about successful creation
    //         $this->sendNotification(
    //             auth()->user()->branch_id,
    //             auth()->user()->staff_id,
    //             "Staff App",
    //             "Assignment Created",
    //             "Assignment '{$request->title}' has been assigned to " . count($students) . " students",
    //             auth()->user()->staff_id
    //         );

    //         return response()->json([
    //             'status' => 200,
    //             'message' => 'Assignment created for all students',
    //             'total_students' => count($assignments),
    //             'data' => $assignments
    //         ], 201);

    //     } catch (\Exception $e) {
    //         return response()->json([
    //             'status' => 500,
    //             'message' => 'Failed to create assignment',
    //             'error' => $e->getMessage()
    //         ], 500);
    //     }
    // }

    public function createAssignment(Request $request)
    {
        try {
            $validator = Validator::make($request->all(), [
                'batch_id' => 'required|exists:batches,id',
                'type' => 'required|in:test,project',
                'title' => 'required|string|max:255',
                'description' => 'nullable|string',
                'due_date' => 'nullable|date|after_or_equal:today',
                'files' => 'nullable|array',
                'files.*.file' => 'required_with:files|string',
                'files.*.name' => 'nullable|string'
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => 422,
                    'message' => 'Validation failed',
                    'errors' => $validator->errors()
                ], 422);
            }

            $batchId = $request->batch_id;
            $user = $request->user();

            $students = Training::where('batch_id', $batchId)
                ->where('status', 'active')
                ->pluck('student_id');

            if ($students->isEmpty()) {
                return response()->json([
                    'status' => 404,
                    'message' => 'No students found in this batch'
                ], 404);
            }

            $uploadedFiles = [];

            foreach ($request->input('files', []) as $index => $file) {
                if (empty($file['file'])) {
                    continue;
                }

                $base64 = $file['file'];

                // ============================
                // Handle base64 extraction - handles newlines and whitespace
                // ============================

                // Method 1: Remove all whitespace and newlines first
                $cleanBase64 = preg_replace('/\s+/', '', $base64);

                // Try to match with cleaned string
                if (preg_match('/^data:(.*);base64,(.*)$/', $cleanBase64, $matches)) {
                    $mime = $matches[1];
                    $base64Data = $matches[2];
                }
                // Method 2: Try alternative approach - split by comma
                else if (strpos($base64, ',') !== false) {
                    $parts = explode(',', $base64, 2);
                    if (count($parts) === 2) {
                        if (preg_match('/^data:([^;]+);base64/', $parts[0], $mimeMatches)) {
                            $mime = $mimeMatches[1];
                            $base64Data = preg_replace('/\s+/', '', $parts[1]);
                        } else {
                            continue;
                        }
                    } else {
                        continue;
                    }
                }
                // Method 3: Try to extract using regex with DOTALL flag
                else if (preg_match('/^data:(.*);base64,(.*)$/s', $base64, $matches)) {
                    $mime = $matches[1];
                    $base64Data = preg_replace('/\s+/', '', $matches[2]);
                } else {
                    continue;
                }

                $fileData = base64_decode($base64Data);

                if ($fileData === false) {
                    continue;
                }

                if (strlen($fileData) > 10 * 1024 * 1024) {
                    continue;
                }

                $extension = explode('/', $mime)[1] ?? 'bin';
                $fileName = time() . '_' . Str::random(8) . '_' . $index . '.' . $extension;
                $filePath = 'assignments/file/' . $user->staff_id . '/' . $fileName;

                $saved = Storage::disk('public')->put($filePath, $fileData);

                if (!$saved) {
                    continue;
                }

                $uploadedFiles[] = [
                    'name' => $file['name'] ?? $fileName,
                    'path' => $filePath,
                    'size' => strlen($fileData),
                    'mime_type' => $mime,
                ];
            }

            // If no files were uploaded but files were sent
            if (count($uploadedFiles) === 0 && count($request->input('files', [])) > 0) {
                return response()->json([
                    'status' => 400,
                    'message' => 'Failed to upload files. Please check file format and size.'
                ], 400);
            }

            $assignments = [];

            foreach ($students as $studentId) {
                $data = [
                    'student_id' => $studentId,
                    'branch_id' => auth()->user()->branch_id ?? null,
                    'batch_id' => $batchId,
                    'type' => $request->type,
                    'title' => $request->title,
                    'description' => $request->description,
                    'due_date' => $request->due_date,
                    'status' => StudentAssignment::STATUS_ASSIGNED,
                    'created_by' => auth()->user()->staff_id,
                    'files' => $uploadedFiles
                ];

                $assignments[] = StudentAssignment::create($data);

                $this->sendNotification(
                    auth()->user()->branch_id,
                    $studentId,
                    "Student App",
                    "New Assignment",
                    "You have a new assignment: " . $request->title,
                    auth()->user()->staff_id
                );
            }

            $this->sendNotification(
                auth()->user()->branch_id,
                auth()->user()->staff_id,
                "Staff App",
                "Assignment Created",
                "Assignment '{$request->title}' has been assigned to " . count($students) . " students",
                auth()->user()->staff_id
            );

            return response()->json([
                'status' => 200,
                'message' => 'Assignment created for all students',
                'total_students' => count($assignments),
                'data' => $assignments
            ], 201);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 500,
                'message' => 'Failed to create assignment',
                'error' => $e->getMessage()
            ], 500);
        }
    }


    public function saveFcmToken(Request $request)
    {
        $user = $request->user();
        $request->validate([
            'fcm_token'=>'required'
        ]);

        Staff::where(
            'id',
            $user->staff_id
        )->update([
            'fcm_token'=>$request->fcm_token
        ]);

        return response()->json([
            'status'=>200,
            'message'=>'Token saved successfully'
        ]);
    }

    public function notificationList(Request $request)
    {
        $user = $request->user();

        $perPage = $request->get('per_page', 10);

        $notifications = Notifications::where('customer_id', $user->staff_id)->where('app', "Staff App")
            ->orderBy('created_at', 'desc')
            ->paginate($perPage);

        $data = collect($notifications->items())->map(function ($item) {
            return [
                'id' => $item->id,
                'type' => $item->type,
                'message' => $item->notification_content,
                'app' => $item->app,
                'status' => $item->status,
                'status_text' => $item->status == 1 ? "Read" : "Unread",
                'time' => \Carbon\Carbon::parse($item->created_at)->diffForHumans(), //  2 hours ago
            ];
        });

        return response()->json([
            'status' => 200,
            'data' => $data,
            'pagination' => [
                'current_page' => $notifications->currentPage(),
                'last_page' => $notifications->lastPage(),
                'per_page' => $notifications->perPage(),
                'total' => $notifications->total(),
                'has_more' => $notifications->hasMorePages(),
            ]
        ]);
    }

    public function notificationRead(Request $request)
    {
        $user = $request->user();

        Notifications::where('customer_id', $user->staff_id)->where('app', "Staff App")
        ->where('status', 0)
        ->update(['status' => 1]);

        return response()->json([
            'status' => 200,
            'message' => 'Notification marked as read'
        ]);
    }

    public function notificationClear(Request $request)
    {
        $user = $request->user();

        Notifications::where('customer_id', $user->staff_id)->where('app', "Staff App")
            ->delete(); // all

        return response()->json([
            'status' => 200,
            'message' => 'All notifications cleared'
        ]);
    }

    // Task

    // Get tasks for mobile (staff view)
    // public function getMobileTasks(Request $request)
    // {
    //     $staff = $request->user();

    //     $query = Task::select([
    //             'id',
    //             'task_name',
    //             'notes',
    //             'priority',
    //             'due_date',
    //             'due_time',
    //             'status'
    //         ])
    //         ->with([
    //             'department:id,name',
    //             'assignedByStaff:id,staff_name,profile_image_url'
    //         ])
    //         ->where('assigned_staff_id', $staff->staff_id)
    //         ->where('branch_id', $staff->branch_id);

    //     // Filter
    //     if ($request->filled('status')) {
    //         $query->where('status', $request->status);
    //     }


    //     //  Pagination (instead of get())
    //     $tasks = $query->orderBy('due_date', 'asc')->paginate(10);

    //     //  Transform paginated data
    //     $formattedTasks = collect($tasks->items())->map(function ($task) {
    //         return [
    //             'id' => $task->id,
    //             'task_name' => $task->task_name,
    //             'notes' => $task->notes,
    //             'priority' => $task->priority,

    //             'due_date' => $task->due_date
    //                 ? Carbon::parse($task->due_date)->format('d-m-Y')
    //                 : null,

    //             'due_time' => $task->due_time
    //                 ? Carbon::parse($task->due_time)->format('h:i A')
    //                 : null,

    //             'status' => $task->status,
    //         ];
    //     });

    //     //  Stats (based on full query, not just current page)
    //     $allTasks = $query->get();

    //     $stats = [
    //         'total' => $allTasks->count(),
    //         'todo' => $allTasks->where('status', Task::STATUS_TODO)->count(),
    //         'in_progress' => $allTasks->where('status', Task::STATUS_IN_PROGRESS)->count(),
    //         'overdue' => $allTasks->where('status', Task::STATUS_OVERDUE)->count(),
    //         'completed' => $allTasks->where('status', Task::STATUS_COMPLETED)->count(),
    //         'verified' => $allTasks->where('status', Task::STATUS_VERIFIED)->count(),
    //     ];

    //     return response()->json([
    //         'status' => 200,
    //         'message' => 'Mobile tasks retrieved successfully',
    //         'data' => [
    //             'tasks' => $formattedTasks,

    //             //  Pagination meta (important for mobile)
    //             'pagination' => [
    //                 'current_page' => $tasks->currentPage(),
    //                 'last_page' => $tasks->lastPage(),
    //                 'per_page' => $tasks->perPage(),
    //                 'total' => $tasks->total(),
    //                 'has_more' => $tasks->hasMorePages(),
    //             ],

    //             'stats' => $stats
    //         ]
    //     ]);
    // }
    
    
     // Get tasks for mobile (staff view)
    public function getMobileTasks(Request $request)
    {
        $staff = $request->user();
 
        $query = Task::select([
                'id',
                'task_name',
                'notes',
                'priority',
                'due_date',
                'due_time',
                'completion_notes',
                'status'
            ])
            ->with([
                'department:id,name',
                'assignedByStaff:id,staff_name,profile_image_url',
                'documents' // Load documents relationship
            ])
            ->where('assigned_staff_id', $staff->staff_id)
            ->where('branch_id', $staff->branch_id);
 
       // Status filter
            if ($request->filled('status')) {
                $query->where('status', $request->status);
            }
 
            // Date filter
            if ($request->filled('from_date') && $request->filled('to_date')) {
                $query->whereBetween('due_date', [
                    $request->from_date,
                    $request->to_date
                ]);
            } elseif ($request->filled('from_date')) {
                $query->whereDate('due_date', '>=', $request->from_date);
            } elseif ($request->filled('to_date')) {
                $query->whereDate('due_date', '<=', $request->to_date);
            }
 
        // Pagination (instead of get())
        $tasks = $query->orderBy('due_date', 'asc')->paginate(1500);
 
        // Transform paginated data
        $formattedTasks = collect($tasks->items())->map(function ($task) {
            // Transform documents with full URLs
            $documents = $task->documents ? $task->documents->map(function ($doc) {
                return [
                    'id' => $doc->id,
                    'document_name' => $doc->document_name,
                    'document_type' => $doc->document_type,
                    'upload_type' => $doc->upload_type,
                    'file_size' => $doc->file_size,
                    'document_url' => asset('storage/' . $doc->document_path),
                    'created_at' => $doc->created_at ? Carbon::parse($doc->created_at)->format('d-m-Y H:i') : null
                ];
            }) : [];
 
            return [
                'id' => $task->id,
                'task_name' => $task->task_name,
                'notes' => $task->notes,
                'completion_notes' => $task->completion_notes,
                'priority' => $task->priority,
                'due_date' => $task->due_date
                    ? Carbon::parse($task->due_date)->format('d-m-Y')
                    : null,
                'due_time' => $task->due_time
                    ? Carbon::parse($task->due_time)->format('h:i A')
                    : null,
                'status' => $task->status,
                'documents' => $documents,
                'documents_count' => $documents->count(),
                'department' => $task->department ? [
                    'id' => $task->department->id,
                    'name' => $task->department->name
                ] : null,
                'assigned_by' => $task->assignedByStaff ? [
                    'id' => $task->assignedByStaff->id,
                    'staff_name' => $task->assignedByStaff->staff_name,
                    'profile_image_url' => $task->assignedByStaff->profile_image_url
                ] : null
            ];
        });
 
        // Stats (based on full query, not just current page)
        $allTasks = $query->get();
 
        $stats = [
            'total' => $allTasks->count(),
            'todo' => $allTasks->where('status', Task::STATUS_TODO)->count(),
            'in_progress' => $allTasks->where('status', Task::STATUS_IN_PROGRESS)->count(),
            'overdue' => $allTasks->where('status', Task::STATUS_OVERDUE)->count(),
            'completed' => $allTasks->where('status', Task::STATUS_COMPLETED)->count(),
            'verified' => $allTasks->where('status', Task::STATUS_VERIFIED)->count(),
        ];
 
        return response()->json([
            'status' => 200,
            'message' => 'Mobile tasks retrieved successfully',
            'data' => [
                'tasks' => $formattedTasks,
                'pagination' => [
                    'current_page' => $tasks->currentPage(),
                    'last_page' => $tasks->lastPage(),
                    'per_page' => $tasks->perPage(),
                    'total' => $tasks->total(),
                    'has_more' => $tasks->hasMorePages(),
                ],
                'stats' => $stats
            ]
        ]);
    }

    // Staff starts task
    public function startTask(Request $request, $id)
    {
        $staff = $request->user();

        $task = Task::where('id', $id)
            ->where('assigned_staff_id', $staff->staff_id)
            ->first();

        if (!$task) {
            return response()->json([
                'status' => 404,
                'message' => 'Task not found or not assigned to you'
            ], 404);
        }

        if ($task->status !== Task::STATUS_TODO && $task->status !== Task::STATUS_OVERDUE) {
            return response()->json([
                'status' => 400,
                'message' => 'Task cannot be started from current status'
            ], 400);
        }

        $task->markAsStarted();

        return response()->json([
            'status' => 200,
            'message' => 'Task started successfully',
               'data' => [
                    'id' => $task->id,
                    'task_name' => $task->task_name,
                    'status' => $task->status,
                    'started_at' => $task->started_at,
                ]
        ]);
    }


    // Staff completes task
    // public function completeTask(Request $request, $id)
    // {
    //     $staff = $request->user();
 
    //     $validator = Validator::make($request->all(), [
    //         'completion_notes' => 'nullable|string|max:500',
    //         'documents' => 'nullable|array',
    //         'documents.*.file' => 'required_with:documents|string',
    //         'documents.*.name' => 'required_with:documents|string|max:255',
    //         'documents.*.type' => 'nullable|string' // 'created' or 'submitted'
    //     ]);
 
    //     if ($validator->fails()) {
    //         return response()->json([
    //             'status' => 422,
    //             'errors' => $validator->errors()
    //         ], 422);
    //     }
 
    //     $task = Task::where('id', $id)
    //         ->where('assigned_staff_id', $staff->staff_id)
    //         ->where('branch_id', $staff->branch_id)
    //         ->first();
 
    //     if (!$task) {
    //         return response()->json([
    //             'status' => 404,
    //             'message' => 'Task not found or not assigned to you'
    //         ], 404);
    //     }
 
    //     // Check if task can be completed
    //     if (!in_array($task->status, [Task::STATUS_TODO, Task::STATUS_IN_PROGRESS, Task::STATUS_OVERDUE])) {
    //         return response()->json([
    //             'status' => 400,
    //             'message' => 'Task cannot be completed in its current status'
    //         ], 400);
    //     }
 
    //     // Handle document uploads
    //     $uploadedDocuments = [];
    //     if ($request->has('documents') && is_array($request->documents)) {
    //         foreach ($request->documents as $index => $documentData) {
    //             if (empty($documentData['file'])) {
    //                 continue;
    //             }
 
    //             $base64 = $documentData['file'];
    //             $documentName = $documentData['name'] ?? 'document_' . ($index + 1);
    //             $documentType = $documentData['type'] ?? 'submitted'; // Default to 'submitted'
 
    //             // Extract base64 data
    //             $cleanBase64 = preg_replace('/\s+/', '', $base64);
 
    //             // Try different patterns to extract base64 data
    //             $mime = null;
    //             $base64Data = null;
 
    //             // Method 1: Standard data URL format
    //             if (preg_match('/^data:(.*);base64,(.*)$/', $cleanBase64, $matches)) {
    //                 $mime = $matches[1];
    //                 $base64Data = $matches[2];
    //             }
    //             // Method 2: Split by comma
    //             else if (strpos($base64, ',') !== false) {
    //                 $parts = explode(',', $base64, 2);
    //                 if (count($parts) === 2) {
    //                     if (preg_match('/^data:([^;]+);base64/', $parts[0], $mimeMatches)) {
    //                         $mime = $mimeMatches[1];
    //                         $base64Data = preg_replace('/\s+/', '', $parts[1]);
    //                     }
    //                 }
    //             }
    //             // Method 3: Direct regex with DOTALL flag
    //             else if (preg_match('/^data:(.*);base64,(.*)$/s', $base64, $matches)) {
    //                 $mime = $matches[1];
    //                 $base64Data = preg_replace('/\s+/', '', $matches[2]);
    //             }
 
    //             // Skip if no valid data
    //             if (!$mime || !$base64Data) {
    //                 continue;
    //             }
 
    //             // Decode base64
    //             $fileData = base64_decode($base64Data);
    //             if ($fileData === false) {
    //                 continue;
    //             }
 
    //             // Check file size (max 10MB)
    //             if (strlen($fileData) > 10 * 1024 * 1024) {
    //                 continue;
    //             }
 
    //             // Generate filename
    //             $extension = explode('/', $mime)[1] ?? 'bin';
    //             $safeExtension = $this->getSafeExtension($extension);
 
    //             // Create unique filename
    //             $fileName = time() . '_' . Str::random(10) . '_' . ($index + 1) . '.' . $safeExtension;
    //             $filePath = 'task_documents/' . $task->id . '/completion/' . $fileName;
 
    //             // Save file
    //             $saved = Storage::disk('public')->put($filePath, $fileData);
 
    //             if (!$saved) {
    //                 continue;
    //             }
 
    //             // Create document record
    //             $document = TaskDocument::create([
    //                 'task_id' => $task->id,
    //                 'document_name' => $documentName,
    //                 'document_path' => $filePath,
    //                 'document_type' => $safeExtension,
    //                 'file_size' => strlen($fileData),
    //                 'uploaded_by' => $staff->staff_id,
    //                 'upload_type' => $documentType // 'created' or 'submitted'
    //             ]);
 
    //             $uploadedDocuments[] = [
    //                 'id' => $document->id,
    //                 'name' => $documentName,
    //                 'path' => $filePath,
    //                 'size' => strlen($fileData),
    //                 'mime_type' => $mime,
    //                 'type' => $documentType
    //             ];
    //         }
    //     }
 
    //     // Mark task as completed
    //     $task->markAsCompleted($request->completion_notes);
 
    //     // Load documents for response
    //     $task->load(['documents']);
 
    //     // Add full URLs to documents
    //     if ($task->documents) {
    //         $task->documents->transform(function ($doc) {
    //             $doc->document_url = asset('storage/' . $doc->document_path);
    //             return $doc;
    //         });
    //     }
 
    //     return response()->json([
    //         'status' => 200,
    //         'message' => 'Task completed successfully',
    //         'data' => [
    //             'id' => $task->id,
    //             'task_name' => $task->task_name,
    //             'status' => $task->status,
    //             'started_at' => $task->started_at,
    //             'completed_at' => $task->completed_at,
    //             'completion_notes' => $task->completion_notes,
    //             'documents_uploaded' => count($uploadedDocuments),
    //             'documents' => $task->documents
    //         ]
    //     ]);
    // }
    
    // Staff completes task
    public function completeTask(Request $request, $id)
    {
        $staff = $request->user();
 
        $validator = Validator::make($request->all(), [
            'completion_notes' => 'nullable|string|max:500',
            'documents' => 'nullable|array',
            'documents.*.file' => 'required_with:documents|string',
            'documents.*.name' => 'required_with:documents|string|max:255',
            'documents.*.type' => 'nullable|string' // 'created' or 'submitted'
        ]);
 
        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'errors' => $validator->errors()
            ], 422);
        }
 
        $task = Task::where('id', $id)
            ->where('assigned_staff_id', $staff->staff_id)
            ->where('branch_id', $staff->branch_id)
            ->first();
 
        if (!$task) {
            return response()->json([
                'status' => 404,
                'message' => 'Task not found or not assigned to you'
            ], 404);
        }
 
        // Check if task can be completed
        if (!in_array($task->status, [Task::STATUS_TODO, Task::STATUS_IN_PROGRESS, Task::STATUS_OVERDUE])) {
            return response()->json([
                'status' => 400,
                'message' => 'Task cannot be completed in its current status'
            ], 400);
        }
 
        // Handle document uploads
        $uploadedDocuments = [];
        if ($request->has('documents') && is_array($request->documents)) {
            foreach ($request->documents as $index => $documentData) {
                if (empty($documentData['file'])) {
                    continue;
                }
 
                $base64 = $documentData['file'];
                $documentName = $documentData['name'] ?? 'document_' . ($index + 1);
                $documentType = $documentData['type'] ?? 'submitted'; // Default to 'submitted'
 
                // Extract base64 data
                $cleanBase64 = preg_replace('/\s+/', '', $base64);
 
                // Try different patterns to extract base64 data
                $mime = null;
                $base64Data = null;
 
                // Method 1: Standard data URL format
                if (preg_match('/^data:(.*);base64,(.*)$/', $cleanBase64, $matches)) {
                    $mime = $matches[1];
                    $base64Data = $matches[2];
                }
                // Method 2: Split by comma
                else if (strpos($base64, ',') !== false) {
                    $parts = explode(',', $base64, 2);
                    if (count($parts) === 2) {
                        if (preg_match('/^data:([^;]+);base64/', $parts[0], $mimeMatches)) {
                            $mime = $mimeMatches[1];
                            $base64Data = preg_replace('/\s+/', '', $parts[1]);
                        }
                    }
                }
                // Method 3: Direct regex with DOTALL flag
                else if (preg_match('/^data:(.*);base64,(.*)$/s', $base64, $matches)) {
                    $mime = $matches[1];
                    $base64Data = preg_replace('/\s+/', '', $matches[2]);
                }
 
                // Skip if no valid data
                if (!$mime || !$base64Data) {
                    continue;
                }
 
                // Decode base64
                $fileData = base64_decode($base64Data);
                if ($fileData === false) {
                    continue;
                }
 
                // Check file size (max 10MB)
                if (strlen($fileData) > 10 * 1024 * 1024) {
                    continue;
                }
 
                // Get extension from mime type or file name
                $extension = $this->getExtensionFromMime($mime);
 
                // If extension is still not found, try to get from file name
                if ($extension === 'bin' && !empty($documentName)) {
                    $nameParts = explode('.', $documentName);
                    if (count($nameParts) > 1) {
                        $extFromName = strtolower(end($nameParts));
                        // Check if it's a valid extension
                        $validExtensions = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'jpg', 'jpeg', 'png', 'gif', 'txt', 'zip', 'csv'];
                        if (in_array($extFromName, $validExtensions)) {
                            $extension = $extFromName;
                        }
                    }
                }
 
                // If still 'bin', try to detect from file signature
                if ($extension === 'bin') {
                    $extension = $this->detectExtensionFromFileData($fileData);
                }
 
                // Create unique filename
                $fileName = time() . '_' . Str::random(10) . '_' . ($index + 1) . '.' . $extension;
                $filePath = 'task_documents/' . $task->id . '/completion/' . $fileName;
 
                // Save file
                $saved = Storage::disk('public')->put($filePath, $fileData);
 
                if (!$saved) {
                    continue;
                }
 
                // Create document record
                $document = TaskDocument::create([
                    'task_id' => $task->id,
                    'document_name' => $documentName,
                    'document_path' => $filePath,
                    'document_type' => $extension,
                    'file_size' => strlen($fileData),
                    'uploaded_by' => $staff->staff_id,
                    'upload_type' => $documentType // 'created' or 'submitted'
                ]);
 
                $uploadedDocuments[] = [
                    'id' => $document->id,
                    'name' => $documentName,
                    'path' => $filePath,
                    'size' => strlen($fileData),
                    'mime_type' => $mime,
                    'type' => $documentType
                ];
            }
        }
 
        // Mark task as completed
        $task->markAsCompleted($request->completion_notes);
 
        // Load documents for response
        $task->load(['documents']);
 
        // Add full URLs to documents
        if ($task->documents) {
            $task->documents->transform(function ($doc) {
                $doc->document_url = asset('storage/' . $doc->document_path);
                return $doc;
            });
        }
 
        return response()->json([
            'status' => 200,
            'message' => 'Task completed successfully',
            'data' => [
                'id' => $task->id,
                'task_name' => $task->task_name,
                'status' => $task->status,
                'started_at' => $task->started_at,
                'completed_at' => $task->completed_at,
                'completion_notes' => $task->completion_notes,
                'documents_uploaded' => count($uploadedDocuments),
                'documents' => $task->documents
            ]
        ]);
    }
 
    /**
     * Get extension from MIME type with comprehensive mapping
     */
    private function getExtensionFromMime($mime)
    {
        $mimeMap = [
            // Images
            'image/jpeg' => 'jpg',
            'image/jpg' => 'jpg',
            'image/png' => 'png',
            'image/gif' => 'gif',
            'image/webp' => 'webp',
            'image/svg+xml' => 'svg',
            'image/bmp' => 'bmp',
            'image/tiff' => 'tiff',
 
            // Documents
            'application/pdf' => 'pdf',
            'application/msword' => 'doc',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document' => 'docx',
            'application/vnd.ms-excel' => 'xls',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' => 'xlsx',
            'application/vnd.ms-powerpoint' => 'ppt',
            'application/vnd.openxmlformats-officedocument.presentationml.presentation' => 'pptx',
 
            // Text
            'text/plain' => 'txt',
            'text/csv' => 'csv',
            'text/html' => 'html',
            'text/xml' => 'xml',
            'application/json' => 'json',
 
            // Archives
            'application/zip' => 'zip',
            'application/x-rar-compressed' => 'rar',
            'application/x-7z-compressed' => '7z',
 
            // Audio
            'audio/mpeg' => 'mp3',
            'audio/wav' => 'wav',
            'audio/ogg' => 'ogg',
 
            // Video
            'video/mp4' => 'mp4',
            'video/mpeg' => 'mpeg',
            'video/quicktime' => 'mov',
            'video/x-msvideo' => 'avi',
        ];
 
        // Clean the mime type (remove charset if present)
        $cleanMime = strtolower(explode(';', $mime)[0]);
 
        return $mimeMap[$cleanMime] ?? 'bin';
    }
 
    /**
     * Detect extension from file data using magic bytes
     */
    private function detectExtensionFromFileData($fileData)
    {
        $signatures = [
            // Images
            'FFD8FF' => 'jpg',      // JPEG
            '89504E47' => 'png',    // PNG
            '47494638' => 'gif',    // GIF
            '424D' => 'bmp',        // BMP
            '49492A00' => 'tiff',   // TIFF (little endian)
            '4D4D002A' => 'tiff',   // TIFF (big endian)
            '52494646' => 'webp',   // WebP
 
            // Documents
            '25504446' => 'pdf',    // PDF
            'D0CF11E0' => 'doc',    // MS Office (doc, xls, ppt)
            '504B0304' => 'zip',    // ZIP (docx, xlsx, pptx, zip)
            '504B0506' => 'zip',    // ZIP (empty)
            '504B0708' => 'zip',    // ZIP (spanned)
 
            // Text
            'EFBBBF' => 'txt',      // UTF-8 BOM
            'FEFF' => 'txt',        // UTF-16 BE BOM
            'FFFE' => 'txt',        // UTF-16 LE BOM
 
            // Archives
            '52617221' => 'rar',    // RAR
            '377ABCAF' => '7z',     // 7-Zip
 
            // Video
            '0000001466747970' => 'mp4',  // MP4
            '1A45DFA3' => 'mkv',          // MKV
            '000001BA' => 'mpeg',          // MPEG
            '000001B3' => 'mpeg',          // MPEG
 
            // Audio
            'FFFB' => 'mp3',        // MP3
            '494433' => 'mp3',      // MP3 with ID3 tag
            '52494646' => 'wav',    // WAV (RIFF)
            '4F676753' => 'ogg',    // OGG
        ];
 
        // Get first 12 bytes as hex
        $hex = bin2hex(substr($fileData, 0, 12));
 
        foreach ($signatures as $signature => $extension) {
            // Check if hex starts with the signature (case insensitive)
            if (stripos($hex, $signature) === 0) {
                return $extension;
            }
        }
 
        return 'bin';
    }
    
    
    
    // Helper method to get safe extension
    private function getSafeExtension($extension)
    {
        $safeExtensions = [
            'pdf' => 'pdf',
            'doc' => 'doc',
            'docx' => 'docx',
            'xls' => 'xls',
            'xlsx' => 'xlsx',
            'jpg' => 'jpg',
            'jpeg' => 'jpeg',
            'png' => 'png',
            'gif' => 'gif',
            'txt' => 'txt',
            'zip' => 'zip',
            'csv' => 'csv',
            'ppt' => 'ppt',
            'pptx' => 'pptx',
            'mp4' => 'mp4',
            'mov' => 'mov',
            'avi' => 'avi'
        ];
 
        $extension = strtolower($extension);
        return $safeExtensions[$extension] ?? 'bin';
    }
    
    
     public function startOnboardTask(Request $request, $id)
    {
        try {
            DB::beginTransaction();

            $user = $request->user();

            // Find the onboard task
            $onboardTask = OnboardTask::where('id', $id)
                ->first();

            if (!$onboardTask) {
                return response()->json([
                    'status' => 404,
                    'message' => 'Task not found'
                ], 404);
            }

            // Get staff details
            $staff = Staff::find($user->staff_id);

            if (!$staff) {
                return response()->json([
                    'status' => 404,
                    'message' => 'Staff not found'
                ], 404);
            }

            // Calculate due date: DOJ + due_days
            $doj = Carbon::parse($staff->doj);
            $dueDate = $doj->copy()->addDays($onboardTask->due_days);

            // Set due time to current time
            $dueTime = Carbon::now()->format('H:i:s');

            // Create the task
            $task = Task::create([
                'task_name' => $onboardTask->task_name,
                'priority' => $onboardTask->priority,
                'due_date' => $dueDate->format('Y-m-d'),
                'due_time' => $dueTime,
                'is_recurring' => false,
                'recurring_type' => null,
                'onboard_task_id' => $onboardTask->id,
                'notes' => $onboardTask->notes,
                'department_id' => $onboardTask->department_id,
                'assigned_staff_id' => $staff->id,
                'assigned_by' => $onboardTask->created_by,
                'branch_id' => $onboardTask->branch_id,
                'status' => Task::STATUS_IN_PROGRESS,
            ]);

            DB::commit();

            return response()->json([
                'status' => 200,
                'message' => 'Task started successfully',
                'data' => [
                    'id' => $task->id,
                    'task_name' => $task->task_name,
                    'status' => $task->status,
                    'due_date' => $task->due_date,
                    'due_time' => $task->due_time,
                    'started_at' => $task->started_at,
                    'assigned_staff' => $staff->staff_name,
                ]
            ], 200);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'status' => 500,
                'message' => 'Failed to start task',
                'error' => $e->getMessage()
            ], 500);
        }
    }




}
