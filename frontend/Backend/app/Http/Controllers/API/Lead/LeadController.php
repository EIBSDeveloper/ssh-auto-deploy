<?php

namespace App\Http\Controllers\API\Lead;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\Lead;
use Illuminate\Support\Facades\Hash;
use App\Models\LeadSource;
use App\Models\Staff;
use App\Models\Course;
use App\Models\Batch;
use App\Models\Branch;
use App\Models\Transaction;
use App\Models\Training;
use App\Models\Student;
use App\Models\Reminder;
use Carbon\Carbon;
use Maatwebsite\Excel\Facades\Excel;
use App\Traits\LogsLeadHistory;

class LeadController extends Controller
{

    use LogsLeadHistory;

    public function listLead(Request $request)
    {
        $user = $request->user();
        $query = Lead::with([
            'assignStaff:id,staff_name,department_id',
            'assignStaff.departments:id,name',
            'leadSource:id,name',
        ]);

        // SEARCH
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('lead_name', 'like', "%{$search}%")
                    ->orWhere('lead_mobile', 'like', "%{$search}%")
                    ->orWhere('lead_email', 'like', "%{$search}%")
                    ->orWhereHas('assignStaff', function ($s) use ($search) {
                        $s->where('staff_name', 'like', "%{$search}%");
                    });
            });
        }

        // Filter by custom_type_id (1 = Lead, others = Others)
        if ($request->filled('custom_type')) {
            if ($request->custom_type === 'lead') {
                $query->where('contact_type_id', 1);
            } elseif ($request->custom_type === 'others') {
                $query->where('contact_type_id', '!=', 1);
            }
        } else {
            // Default: show only leads (contact_type_id = 1)
            $query->where('contact_type_id', 1);
        }

        // Filter by status
        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        // Filter by lead source
        if ($request->filled('source_id')) {
            $query->where('lead_source_id', $request->source_id);
        }

        // Filter by staff
        if ($request->filled('staff_id')) {
            $query->where('assign_to', $request->staff_id);
        }

        // Filter by lead course
        if ($request->filled('course_id')) {
            $query->whereJsonContains('course_ids', (int) $request->course_id);
        }

        // Filter by priority
        if ($request->filled('priority')) {
            $query->where('lead_priority', $request->priority);
        }
        
        // Date range filter
        if ($request->filled('date_from')) {
            $query->whereDate('created_at', '>=', $request->date_from);
        }
        if ($request->filled('date_to')) {
            $query->whereDate('created_at', '<=', $request->date_to);
        }
        

        // Status exclusions based on custom_type
        if ($request->filled('custom_type')) {
            if ($request->custom_type === 'lead') {
                $query->whereNotIn('status', [2, 7]);
            } elseif ($request->custom_type === 'others') {
                $query->whereNotIn('status', [2]);
            }
        }

        // Branch filter
        $query->where('branch_id', $user->branch_id);

        // Select columns
        $query->select(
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
            'course_ids',
            'assign_to',
            'insta_id',
            'address',
            'qualification',
            'created_at',
            'contact_type_id'
        );

        // PAGINATION
        $perPage = $request->per_page ?? 10;
        $leads = $query->latest()->paginate($perPage);

        // Transform collection to add course_names
        $leads->getCollection()->transform(function ($lead) {
            $lead->course_names = $lead->course_names; // Make sure this relationship exists
            return $lead;
        });

        return response()->json([
            'status' => true,
            'message' => 'Lead list retrieved successfully',
            'data' => $leads,
        ], 200);
    }

    public function addLead(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'lead_name' => 'required|string|min:2|max:255',
            'lead_source_id' => 'required|exists:lead_sources,id',
            'assign_to' => 'nullable|exists:staffs,id',
            'lead_priority' => 'required|in:low,medium,high',
            'lead_mobile' => 'required|string|min:10|max:15',
            'lead_email' => 'nullable|email',
            'lead_value' => 'nullable|numeric|min:0',
            'course_ids' => 'nullable|array',
            'course_ids.*' => 'exists:courses,id',
        ]);

        $user = $request->user();

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $lead = Lead::create([
                'lead_name' => $request->lead_name,
                'lead_source_id' => $request->lead_source_id,
                'lead_mobile' => $request->lead_mobile,
                'lead_email' => $request->lead_email,
                'lead_value' => $request->lead_value ?? 0,
                'lead_priority' => $request->lead_priority,
                'assign_to' => $request->assign_to ?? null,
                'insta_id' => $request->insta_id ?? null,
                'address' => $request->address ?? null,
                'qualification' => $request->qualification ?? null,
                'course_ids' => $request->course_ids,
                'branch_id' => $user->branch_id ?? 1,
                'created_by' => $user->staff_id ?? 1,
                'updated_by' => $user->staff_id ?? 1,
            ]);

            return response()->json([
                'status' => true,
                'message' => 'Lead created successfully',
                'data' => $lead->load('assignStaff', 'leadSource')
            ], 201);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to create lead: ' . $e->getMessage()
            ], 500);
        }
    }

    public function updateLead(Request $request, $id)
    {
        $lead = Lead::find($id);

        if (!$lead) {
            return response()->json([
                'status' => false,
                'message' => 'Lead not found'
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'lead_name' => 'sometimes|string|min:2|max:255',
            'lead_source_id' => 'sometimes|exists:lead_sources,id',
            'assign_to' => 'nullable|exists:staffs,id',
            'lead_priority' => 'sometimes|in:low,medium,high',
            'lead_mobile' => 'sometimes|min:10|max:15',
            'lead_email' => 'nullable|email',
            'lead_value' => 'nullable|numeric|min:0',
            'course_ids' => 'nullable|array',
            'course_ids.*' => 'exists:courses,id',
            'insta_id' => 'nullable|string|max:255',
            'address' => 'nullable|string|max:1000',
            'qualification' => 'nullable|string|max:255',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $user = $request->user();

            // Get the original data before changes
            $originalData = $lead->getOriginal();

            // Define fillable fields
            $fillableFields = [
                'lead_name', 'lead_source_id', 'assign_to', 'lead_priority',
                'lead_mobile', 'lead_email', 'lead_value', 'course_ids',
                'insta_id', 'address', 'qualification',
            ];

            $updateData = [];
            $changedFields = [];

            foreach ($fillableFields as $field) {
                if ($request->has($field)) {
                    $updateData[$field] = $request->$field;
                    // Check if value changed
                    if ($lead->$field != $request->$field) {
                        $changedFields[] = $field;
                    }
                }
            }

            $updateData['updated_by'] = $user->staff_id ?? 1;

            // Only update if there are changes
            if (!empty($updateData)) {
                $lead->update($updateData);
            }

            // Log changes if any
            if (!empty($changedFields)) {
                $changes = [];
                foreach ($changedFields as $field) {
                    $changes[$field] = [
                        'old' => $originalData[$field] ?? null,
                        'new' => $lead->$field
                    ];
                }

                $this->logLeadHistory(
                    $lead->id,
                    'lead_updated',
                    'lead_details',
                    json_encode($originalData),
                    json_encode($lead->toArray()),
                    [
                        'changed_fields' => $changedFields,
                        'changes' => $changes,
                        'updated_by' => $user->staff_id ?? 1
                    ],
                    "Lead updated. Fields changed: " . implode(', ', $changedFields)
                );
            }

            return response()->json([
                'status' => true,
                'message' => !empty($changedFields) ? 'Lead updated successfully' : 'No changes made',
                'data' => $lead->fresh()->load('assignStaff', 'leadSource')
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to update lead: ' . $e->getMessage()
            ], 500);
        }
    }

    public function getLead($id)
    {
        $lead = Lead::with(['assignStaff', 'leadSource'])->find($id);

        if (!$lead) {
            return response()->json([
                'status' => false,
                'message' => 'Lead not found'
            ], 404);
        }

        return response()->json([
            'status' => true,
            'message' => 'Lead retrieved successfully',
            'data' => $lead
        ], 200);
    }

    public function deleteLead($id)
    {
        $lead = Lead::find($id);

        if (!$lead) {
            return response()->json([
                'status' => false,
                'message' => 'Lead not found'
            ], 404);
        }

        try {
            $user = auth()->user();
            $oldStatus = $lead->status;
            $leadData = $lead->toArray(); // Store lead data before update

            // Update status to 2 (Deleted/Archived)
            $lead->update([
                'status' => 2,
                'updated_by' => $user->staff_id ?? 1,
            ]);

            // Log the deletion
            $this->logLeadHistory(
                $lead->id,
                'lead_deleted',
                'status',
                $oldStatus,
                2,
                [
                    'deleted_by' => $user->staff_id ?? 1,
                    'deleted_at' => now()->toDateTimeString(),
                    'lead_data' => $leadData,
                    'lead_name' => $lead->lead_name,
                    'lead_mobile' => $lead->lead_mobile,
                    'lead_email' => $lead->lead_email
                ],
                "Lead '{$lead->lead_name}' (ID: {$lead->id}) was deleted/archived"
            );

            return response()->json([
                'status' => true,
                'message' => 'Lead deleted successfully',
                'data' => [
                    'lead_id' => $lead->id,
                    'lead_name' => $lead->lead_name,
                    'status' => 2,
                    'deleted_at' => now()
                ]
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to delete lead: ' . $e->getMessage()
            ], 500);
        }
    }

     public function assignStaffLead(Request $request, $id)
    {
        $validator = Validator::make($request->all(), [
            'assign_staff_id' => 'required|exists:staffs,id'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        $lead = Lead::find($id);

        if (!$lead) {
            return response()->json([
                'status' => false,
                'message' => 'Lead not found'
            ], 404);
        }

        try {
            $user = $request->user();
            $lead->update([
                'assign_to' => $request->assign_staff_id,
                'updated_by' => $user->staff_id ?? 1
            ]);

            return response()->json([
                'status' => true,
                'message' => 'Staff assigned successfully',
                'data' => $lead->load('assignStaff')
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to assign staff: ' . $e->getMessage()
            ], 500);
        }
    }

    public function bulkUploadLead(Request $request)
    {
        DB::beginTransaction();

        try {
            // Validate request
            $validator = Validator::make($request->all(), [
                'file' => 'required|file|mimes:xlsx,xls,csv|max:5120', // 5MB max
                'lead_source_id' => 'required|exists:lead_sources,id',
                'assign_to' => 'nullable|exists:staffs,id',
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => false,
                    'message' => 'Validation failed',
                    'errors' => $validator->errors()
                ], 422);
            }

            $user = $request->user();
            $leadSourceId = $request->lead_source_id;
            $assignTo = $request->assign_to;
            $marketingEventId = $request->marketing_event_id;

            // Get lead source
            $leadSource = LeadSource::find($leadSourceId);
            if (!$leadSource) {
                return response()->json([
                    'status' => false,
                    'message' => 'Lead source not found'
                ], 404);
            }

            // Get marketing event if provided
            $event = null;


            // Read and process the Excel file
            $file = $request->file('file');
            $data = Excel::toArray([], $file);

            if (empty($data) || empty($data[0])) {
                return response()->json([
                    'status' => false,
                    'message' => 'The uploaded file is empty'
                ], 400);
            }

            $rows = $data[0];
            $headers = array_shift($rows);
            $headersLower = array_map(fn($h) => strtolower(trim($h)), $headers);

            $columnMap = [
                'name' => ['name', 'full name', 'student name'],
                'mobile' => ['mobile', 'phone', 'phone number'],
                'email' => ['email', 'email address'],
                'lead_value' => ['lead_value', 'value'],
                'priority' => ['priority']
            ];

            $indexes = [];

            foreach ($columnMap as $key => $possibleNames) {
                foreach ($possibleNames as $possible) {
                    $index = array_search($possible, $headersLower);
                    if ($index !== false) {
                        $indexes[$key] = $index;
                        break;
                    }
                }
            }

            if (!isset($indexes['name']) || !isset($indexes['mobile'])) {
                return response()->json([
                    'status' => false,
                    'message' => 'Missing required columns (name/mobile)'
                ], 400);
            }

            $nameIndex = $indexes['name'];
            $mobileIndex = $indexes['mobile'];
            $emailIndex = $indexes['email'] ?? null;
            $leadValueIndex = $indexes['lead_value'] ?? null;
            $priorityIndex = $indexes['priority'] ?? null;

            $successCount = 0;
            $skippedCount = 0;
            $updatedCount = 0;
            $skippedRows = [];

            foreach ($rows as $rowIndex => $row) {
                $rowNumber = $rowIndex + 2; // +2 because of header and 0-index

                // Skip completely empty rows
                if (empty(array_filter($row))) {
                    continue;
                }

                // Validate required fields
                $name = isset($row[$nameIndex]) ? trim($row[$nameIndex]) : '';
                $mobile = isset($row[$mobileIndex]) ? trim($row[$mobileIndex]) : '';

                if (empty($name)) {
                    $skippedCount++;
                    $skippedRows[] = [
                        'row' => $rowNumber,
                        'reason' => 'Name is required'
                    ];
                    continue;
                }

                if (empty($mobile)) {
                    $skippedCount++;
                    $skippedRows[] = [
                        'row' => $rowNumber,
                        'reason' => 'Mobile number is required'
                    ];
                    continue;
                }

                // Validate mobile number format
                if (!preg_match('/^[0-9]{10}$/', $mobile)) {
                    $skippedCount++;
                    $skippedRows[] = [
                        'row' => $rowNumber,
                        'reason' => "Invalid mobile number: $mobile (must be 10 digits)"
                    ];
                    continue;
                }

                // Get optional fields with validation
                $email = isset($row[$emailIndex]) ? trim($row[$emailIndex]) : null;
                if ($email && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
                    $skippedCount++;
                    $skippedRows[] = [
                        'row' => $rowNumber,
                        'reason' => "Invalid email format: $email"
                    ];
                    continue;
                }

                $leadValue = isset($row[$leadValueIndex]) ? trim($row[$leadValueIndex]) : null;

                if ($leadValue === '' || $leadValue === null) {
                    $leadValue = null;
                } elseif (is_numeric($leadValue)) {
                    $leadValue = (int) $leadValue;
                } else {
                    // AUTO FIX instead of skip
                    $leadValue = 0; // or 0 if you prefer

                    // Optional: log it but DO NOT skip
                    $skippedRows[] = [
                        'row' => $rowNumber,
                        'reason' => "Auto-corrected lead_value: '$leadValue' → null"
                    ];
                }
                $priority = isset($row[$priorityIndex]) ? strtolower(trim($row[$priorityIndex])) : 'medium';

                // Validate priority
                $allowedPriorities = ['low', 'medium', 'high'];
                if (!in_array($priority, $allowedPriorities)) {
                    $priority = 'medium';
                }

                // Check if lead with this mobile already exists
                $existingLead = Lead::where('lead_mobile', $mobile)->first();

                if ($existingLead) {
                    // Update existing lead with new information
                    $updateData = [
                        'lead_name' => $name,
                        'lead_source_id' => $leadSourceId,
                        'updated_by' => $user->staff_id,
                        'updated_at' => now()
                    ];

                    if ($email) $updateData['lead_email'] = $email;
                    if ($leadValue) $updateData['lead_value'] = $leadValue;
                    if ($priority) $updateData['lead_priority'] = $priority;
                    if ($assignTo) $updateData['assign_to'] = $assignTo;

                    $existingLead->update($updateData);
                    $lead = $existingLead;
                    $updatedCount++;

                    // Log lead update
                    $this->logLeadHistory(
                        $lead->id,
                        'updated',
                        'bulk_upload',
                        null,
                        null,
                        ['source' => 'bulk_upload', 'row' => $rowNumber],
                        "Lead updated via bulk upload (Row $rowNumber)"
                    );
                } else {
                    // Create new lead
                    $leadData = [
                        'lead_name' => $name,
                        'lead_mobile' => $mobile,
                        'lead_email' => $email,
                        'lead_value' => $leadValue,
                        'lead_priority' => $priority,
                        'lead_source_id' => $leadSourceId,
                        'branch_id' => $user->branch_id,
                        'created_by' => $user->staff_id,
                        'created_at' => now()
                    ];

                    if ($assignTo) {
                        $leadData['assign_to'] = $assignTo;
                    }

                    $lead = Lead::create($leadData);
                    $successCount++;

                    // Log lead creation
                    $this->logLeadHistory(
                        $lead->id,
                        'created',
                        'bulk_upload',
                        null,
                        null,
                        ['source' => 'bulk_upload', 'row' => $rowNumber],
                        "Lead created via bulk upload (Row $rowNumber)"
                    );
                }

                // Associate lead with marketing event if provided
                if ($event && $lead) {
                    // Check if already associated
                    $alreadyAssociated = DB::table('event_leads')
                        ->where('event_id', $event->id)
                        ->where('lead_id', $lead->id)
                        ->exists();

                    if (!$alreadyAssociated) {
                        DB::table('event_leads')->insert([
                            'event_id' => $event->id,
                            'lead_id' => $lead->id,
                            'assigned_by' => $user->staff_id,
                            'assigned_at' => now(),
                            'created_at' => now()
                        ]);
                    }
                }
            }

            DB::commit();

            // Log bulk upload activity for the event if provided
            if ($event) {
                $this->logEventHistory(
                    $event->id,
                    'bulk_upload',
                    null,
                    null,
                    null,
                    [
                        'success_count' => $successCount,
                        'updated_count' => $updatedCount,
                        'skipped_count' => $skippedCount,
                        'lead_source' => $leadSource->name
                    ],
                    "Bulk uploaded leads from Excel file"
                );
            }

            $totalProcessed = $successCount + $updatedCount;
            $message = "Successfully processed $totalProcessed leads";
            $message .= " (Created: $successCount, Updated: $updatedCount)";
            if ($skippedCount > 0) {
                $message .= ". Skipped: $skippedCount entries";
            }

            return response()->json([
                'status' => true,
                'message' => $message,
                'data' => [
                    'success_count' => $successCount,
                    'updated_count' => $updatedCount,
                    'skipped_count' => $skippedCount,
                    'skipped_rows' => $skippedRows,
                    'event_id' => $marketingEventId,
                    'lead_source_id' => $leadSourceId
                ]
            ]);

        } catch (\Exception $e) {
            DB::rollBack();

            return response()->json([
                'status' => false,
                'message' => 'An error occurred while processing the file: ' . $e->getMessage()
            ], 500);
        }
    }


    public function bulkAssignLead(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'lead_ids' => 'required|array',
            'lead_ids.*' => 'exists:leads,id',
            'assign_staff_id' => 'required|exists:staff,id'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $user = $request->user();
            Lead::whereIn('id', $request->lead_ids)
                ->update([
                    'assign_to' => $request->assign_staff_id,
                    'updated_by' => $user->staff_id ?? 1
                ]);

            return response()->json([
                'status' => true,
                'message' => 'Staff assigned successfully to ' . count($request->lead_ids) . ' leads'
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to bulk assign staff: ' . $e->getMessage()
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
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        $lead = Lead::find($id);

        if (!$lead) {
            return response()->json([
                'status' => false,
                'message' => 'Lead not found'
            ], 404);
        }

        try {
            $user = $request->user();
            $oldStatus = $lead->status;
            $newStatus = $request->status;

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
                8 => 'Lost'
            ];

             // Log the conversion
             $this->logLeadHistory(
                $lead->id,
                'status_update',
                'status',
                $oldStatus,
                $newStatus,
                [
                    'old_status' => $oldStatus,
                    'new_status' => $newStatus,
                    'status_label' => $statusText[$newStatus] ?? 'Unknown',
                    'updated_by' => $user->staff_id ?? 1
                ],
                "Lead status updated from " . ($statusText[$oldStatus] ?? 'Unknown') . " to " . ($statusText[$newStatus] ?? 'Unknown')
            );

            return response()->json([
                'status' => true,
                'message' => 'Lead status updated to ' . ($statusText[$request->status] ?? 'Unknown'),
                'data' => $lead
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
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
                    'status' => false,
                    'errors' => $validator->errors()
                ], 422);
            }

            $lead = Lead::findOrFail($id);
            $oldSubStatus = $lead->sub_status;
            $newSubStatus = $request->sub_status;

            $lead->sub_status = $newSubStatus;
            $lead->save();

            // Log the sub-status change (NOT conversion)
            $this->logLeadHistory(
                $lead->id,
                'sub_status_update',  // Changed from 'converted_to_student'
                'sub_status',
                $oldSubStatus,
                $newSubStatus,
                [
                    'old_sub_status' => $oldSubStatus,
                    'new_sub_status' => $newSubStatus,
                    'updated_by' => auth()->user()->staff_id ?? 1
                ],
                "Lead sub-status updated from {$oldSubStatus} to {$newSubStatus}"
            );


            return response()->json([
                'status' => true,
                'message' => 'Sub status updated successfully',
                'data' => $lead
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to update sub status',
                'error' => $e->getMessage()
            ], 500);
        }
    }


    public function viewLead($id)
    {
        $lead = Lead::with(['leadSource','branch', 'assignStaff', 'histories','histories.performer'])
            ->find($id);

        if (!$lead) {
            return response()->json([
                'status' => false,
                'message' => 'Lead not found'
            ], 404);
        }

        return response()->json([
            'status' => true,
            'data' => [
                'id' => $lead->id,
                'lead_name' => $lead->lead_name,
                'lead_email' => $lead->lead_email,
                'lead_mobile' => $lead->lead_mobile,
                'lead_value' => $lead->lead_value,
                'lead_priority' => $lead->lead_priority,
                'status' => $lead->status,
                'branch_name' => $lead->branch->branch_name ?? null,
                'lead_source_name' => $lead->leadSource->name ?? null,
                'assigned_staff_name' => $lead->assignStaff->staff_name ?? null,
                'created_at' => $lead->created_at,
                'updated_at' => $lead->updated_at,
                'timeline' => $lead->histories,
                'comments' => $lead->comments,
                 'insta_id' => $lead->insta_id,
                'address' => $lead->address,
                'qualification' => $lead->qualification,
            ]
        ]);
    }

    //  public function convertToStudent(Request $request, $id)
    // {
    //     $lead = Lead::find($id);

    //     if (!$lead) {
    //         return response()->json([
    //             'status' => false,
    //             'message' => 'Lead not found'
    //         ], 404);
    //     }

    //     $validator = Validator::make($request->all(), [
    //         'course_id' => 'required|exists:courses,id',
    //         'batch_id' => 'required|exists:batches,id',
    //         'enrollment_date' => 'required|date',
    //         'fees_paid' => 'nullable|numeric|min:0',
    //         'user_name' => 'required|string|unique:students,user_name',
    //         'password' => 'required|string|min:6',
    //         'total_fees' => 'required|numeric|min:0',
    //         'transaction_id' => 'nullable|string',
    //         'remarks' => 'nullable|string',
    //     ]);

    //     if ($validator->fails()) {
    //         return response()->json([
    //             'status' => false,
    //             'errors' => $validator->errors()
    //         ], 422);
    //     }

    //     try {
    //         DB::beginTransaction();

    //         // Generate username if not provided
    //         $username = $request->user_name;
    //         if (!$username) {
    //             $username = $this->generateUsername($lead->lead_name, $lead->lead_mobile);
    //         }
    //         $student_id = $this->generateStudentNumber($lead->branch_id);
    //         // Create student from lead
    //         $student = Student::create([
    //             'student_name' => $lead->lead_name,
    //             'std_id' => $student_id,
    //             'student_mobile' => $lead->lead_mobile,
    //             'student_email' => $lead->lead_email,
    //             'enrollment_date' => Carbon::parse($request->enrollment_date)->format('Y-m-d'),
    //             'user_name' => $username,
    //             'password' => Hash::make($request->password),
    //             'decode' => $request->password,
    //             'lead_id' => $lead->id,
    //             'branch_id' => $lead->branch_id,
    //             'dob' => Carbon::parse($request->dob)->format('Y-m-d'),
    //             'address' => $request->address,
    //             'emergency_contact_name' => $request->emergency_name,
    //             'emergency_contact_number' => $request->emergency_phone,
    //             'created_by' => auth()->user()->staff_id ?? 1,
    //         ]);

    //         // Get course and batch details
    //         $course = Course::find($request->course_id);
    //         $batch = Batch::find($request->batch_id);

    //         // Calculate total fees
    //         $totalFees = $request->total_fees;
    //         $feesPaid = $request->fees_paid ?? 0;
    //         $balanceAmount = $totalFees - $feesPaid;

    //         // Create training record
    //         $training = Training::create([
    //             'branch_id' => $lead->branch_id,
    //             'student_id' => $student->id,
    //             'course_id' => $request->course_id,
    //             'batch_id' => $request->batch_id,
    //             'staff_id' => $request->staff_id ?? null,
    //             'total_fees' => $totalFees,
    //             'fees_paid' => $feesPaid,
    //             'balance_amount' => $balanceAmount,
    //             'enrollment_date' => $request->enrollment_date,
    //             'payment_mode' => 1,
    //             'status' => $feesPaid > 0 ? 'active' : 'pending_payment',
    //             'created_by' => auth()->user()->staff_id ?? 1,
    //         ]);

    //         // Generate invoice number
    //         $invoiceNumber = $this->generateInvoiceNumber($lead->branch_id);

    //         // Create transaction for payment (if any)
    //         $transaction = null;
    //         if ($feesPaid > 0) {
    //             $transaction = Transaction::create([
    //                 'branch_id' => $lead->branch_id,
    //                 'type' => 'credit',
    //                 'source_type' => 'training',
    //                 'source_id' => $training->id,
    //                 'student_id' => $student->id,
    //                 'total' => $feesPaid,
    //                 'credit' => $feesPaid,
    //                 'debit' => 0,
    //                 'invoice_no' => $invoiceNumber,
    //                 'payment_mode' =>  1,
    //                 'transaction_id' => $request->transaction_id,
    //                 'remarks' => $request->remarks,
    //                 'transaction_date' => now(),
    //                 'created_by' => auth()->user()->staff_id ?? 1,
    //                 'status' => 'completed'
    //             ]);
    //         }

    //         // Update lead status to Converted (5)
    //         $lead->update([
    //             'status' => 5,
    //             'converted_to_student' => true,
    //             'converted_at' => now(),
    //             'student_id' => $student->id
    //         ]);

    //         // Log the conversion
    //         $this->logLeadHistory(
    //             $lead->id,
    //             'converted_to_student',
    //             'conversion',
    //             null,
    //             null,
    //             [
    //                 'student_id' => $student->id,
    //                 'course_id' => $request->course_id,
    //                 'batch_id' => $request->batch_id,
    //                 'total_fees' => $totalFees,
    //                 'fees_paid' => $feesPaid
    //             ],
    //             "Lead converted to student successfully"
    //         );

    //         DB::commit();

    //         return response()->json([
    //             'status' => true,
    //             'message' => 'Lead converted to student successfully',
    //             'data' => [
    //                 'student' => $student,
    //                 'training' => $training,
    //                 'transaction' => $transaction,
    //                 'invoice_number' => $invoiceNumber,
    //                 'balance_amount' => $balanceAmount
    //             ]
    //         ], 200);

    //     } catch (\Exception $e) {
    //         DB::rollback();

    //         return response()->json([
    //             'status' => false,
    //             'message' => 'Failed to convert lead: ' . $e->getMessage()
    //         ], 500);
    //     }
    // }
    
     public function convertToStudent(Request $request, $id)
    {
        $lead = Lead::find($id);

        if (!$lead) {
            return response()->json([
                'status' => false,
                'message' => 'Lead not found'
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'course_category_id' => 'required',
            // 'batch_id' => 'required|exists:batches,id',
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

        try {

            DB::beginTransaction();

            // Generate username if not provided

            $username = $request->user_name;

            if (!$username) {
                $username = $this->generateUsername($lead->lead_name, $lead->lead_mobile);
            }
            $student_id = $this->generateStudentNumber($lead->branch_id);

            // Create student from lead

            $student = Student::create([

                'student_name' => $lead->lead_name,
                'std_id' => $student_id,
                'student_mobile' => $lead->lead_mobile,
                'student_email' => $lead->lead_email,
                'course_category_id' => $request->course_category_id,
                'enrollment_date' => Carbon::parse($request->enrollment_date)->format('Y-m-d'),
                'user_name' => $username,
                'password' => Hash::make($request->password),
                'decode' => $request->password,
                'lead_id' => $lead->id,
                'branch_id' => $lead->branch_id,
                'dob' => Carbon::parse($request->dob)->format('Y-m-d'),
                'address' => $request->address,
                'emergency_contact_name' => $request->emergency_name,
                'emergency_contact_number' => $request->emergency_phone,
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
                'course_id' => null,
                'batch_id' => null,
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
                    'payment_mode' =>  1,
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

                'status' => true,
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
                'status' => true,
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
            'status' => true,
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

    private function generateUsername($name, $mobile)
    {
        // Clean the name
        $cleanName = strtolower(preg_replace('/[^a-zA-Z0-9]/', '', $name));

        // Get last 4 digits of mobile
        $mobileLast4 = substr($mobile, -4);

        // Generate username
        $username = $cleanName . $mobileLast4;

        // Check if username exists, if yes add random number
        $counter = 1;
        $originalUsername = $username;
        while (Student::where('user_name', $username)->exists()) {
            $username = $originalUsername . rand(10, 99);
            $counter++;
            if ($counter > 10) break;
        }

        return $username;
    }

     public function getReminder($id)
    {
       $reminder = Reminder::with(['lead', 'assignedStaff'])
        ->where('lead_id', $id)
        ->get();

        if (!$reminder) {
            return response()->json([
                'status' => false,
                'message' => 'Reminder not found'
            ], 404);
        }

        return response()->json([
            'status' => true,
            'data' => $reminder
        ], 200);
    }
}

