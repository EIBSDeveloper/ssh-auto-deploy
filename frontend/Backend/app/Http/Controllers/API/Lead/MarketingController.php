<?php

namespace App\Http\Controllers\API\Lead;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\Marketing;
use App\Models\Lead;
use Carbon\Carbon;
use Maatwebsite\Excel\Facades\Excel;
use App\Traits\LogsEventHistory;

class MarketingController extends Controller
{
    use LogsEventHistory;

    // public function listMarketing(Request $request)
    // {
    //     $query = Marketing::with([
    //         'eventTypes:id,name',
    //     ]);

    //     // SEARCH
    //     if ($request->filled('search')) {
    //         $search = $request->search;
    //         $query->where(function ($q) use ($search) {
    //             $q->where('event_name', 'like', "%{$search}%")
    //                 ->orWhere('location', 'like', "%{$search}%")
    //                 ->orWhereHas('eventTypes', function ($s) use ($search) {
    //                     $s->where('name', 'like', "%{$search}%");
    //                 });
    //         });
    //     }

    //     // Filter by status
    //     if ($request->filled('status')) {
    //         $query->where('status', $request->status);
    //     }

    //     // Filter by event type
    //     if ($request->filled('event_type_id')) {
    //         $query->where('event_type_id', $request->event_type_id);
    //     }

    //     // PAGINATION
    //     $perPage = $request->per_page ?? 10;

    //     $events = $query
    //         ->select('id', 'event_name', 'event_type_id', 'start_date', 'end_date',
    //                 'location', 'target_lead', 'status', 'branch_id', 'created_by',
    //                 'created_at', 'updated_at')
    //         ->where('status', '!=', 2)
    //         ->latest()
    //         ->paginate($perPage);

    //     // Get leads count for each event
    //     foreach ($events as $event) {
    //         $event->leads_count = Lead::where('marketing_event_id', $event->id)->count();
    //     }

    //     // Dashboard statistics
    //     $totalEvents = Marketing::where('status', '!=', 2)->count();
    //     $upcomingEvents = Marketing::where('status', 0)
    //         ->where('start_date', '>=', Carbon::today())
    //         ->count();
    //     $totalLeads = Lead::count();

    //     return response()->json([
    //         'status' => true,
    //         'message' => 'Marketing list retrieved successfully',
    //         'data' => $events,
    //         'dashboard' => [
    //             'total_events' => $totalEvents,
    //             'upcoming_events' => $upcomingEvents,
    //             'total_leads' => $totalLeads
    //         ]
    //     ], 200);
    // }


    public function listMarketing(Request $request)
    {
        $query = Marketing::with([
            'eventTypes:id,name',
        ]);

        // SEARCH
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('event_name', 'like', "%{$search}%")
                    ->orWhere('location', 'like', "%{$search}%")
                    ->orWhereHas('eventTypes', function ($s) use ($search) {
                        $s->where('name', 'like', "%{$search}%");
                    });
            });
        }

        // Filter by status
        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        // Filter by event type
        if ($request->filled('event_type')) {
            $query->where('event_type_id', $request->event_type);
        }

        // Filter by lead source
        if ($request->filled('staff_id')) {
            $query->where('created_by', $request->staff_id);
        }

        // PAGINATION
        $perPage = $request->per_page ?? 10;

        $events = $query
            ->select('id', 'event_name', 'event_type_id', 'start_date', 'end_date',
                    'location', 'target_lead', 'lead_count','status', 'branch_id', 'created_by',
                    'created_at', 'updated_at')
            ->where('status', '!=', 2)
            ->latest()
            ->paginate($perPage);

        // Transform events to add calculated fields
        $events->getCollection()->transform(function ($event) {
            $now = Carbon::now();
            $startDate = Carbon::parse($event->start_date);
            $endDate = Carbon::parse($event->end_date);

            // Get leads count
            $event->leads_count = Lead::where('marketing_event_id', $event->id)->count();

            // Calculate status based on dates
            if ($event->status == 3) {
                // Cancelled status
                $event->status_text = 'CANCELLED';
                $event->status_color = 'danger';
                $event->time_info = 'Cancelled';
                $event->days_info = null;
            } elseif ($now < $startDate) {
                // Upcoming - hasn't started yet
                $daysUntil = (int) $now->diffInDays($startDate);
                $event->status_text = 'UPCOMING';
                $event->status_color = 'info';
                $event->time_info = $daysUntil == 0 ? 'Starts today' : "Starts in {$daysUntil} days";
                $event->days_info = $daysUntil;
            } elseif ($now >= $startDate && $now <= $endDate) {
                // Ongoing - currently running
                $daysLeft = (int) $now->diffInDays($endDate);
                $event->status_text = 'ONGOING';
                $event->status_color = 'warning';
                $event->time_info = $daysLeft == 0 ? 'Ends today' : "{$daysLeft} days remaining";
                $event->days_info = $daysLeft;

                // Calculate progress percentage
                $totalDuration = $startDate->diffInDays($endDate);
                $elapsed = $startDate->diffInDays($now);
                $event->progress = $totalDuration > 0 ? round(($elapsed / $totalDuration) * 100) : 100;
            } elseif ($now > $endDate) {
                // Completed - has ended
                $daysAgo = (int) $now->diffInDays($endDate);
                $event->status_text = 'COMPLETED';
                $event->status_color = 'success';
                $event->time_info = $daysAgo == 0 ? 'Ended today' : "Ended {$daysAgo} days ago";
                $event->days_info = $daysAgo;
                $event->progress = 100;
            } else {
                // Fallback
                $event->status_text = 'UNKNOWN';
                $event->status_color = 'secondary';
                $event->time_info = '';
                $event->days_info = null;
            }

            return $event;
        });

        // Dashboard statistics
        $now = Carbon::now();

        $totalEvents = Marketing::where('status', '!=', 2)->count();

        $upcomingEvents = Marketing::where('status', '!=', 2)
            ->where('start_date', '>', $now)
            ->count();

        $ongoingEvents = Marketing::where('status', '!=', 2)
            ->where('start_date', '<=', $now)
            ->where('end_date', '>=', $now)
            ->count();

        $completedEvents = Marketing::where('status', '!=', 2)
            ->where('end_date', '<', $now)
            ->count();

        $cancelledEvents = Marketing::where('status', 3)->count();

        $totalLeads = Lead::whereNotNull('marketing_event_id')
                    ->where('marketing_event_id', '>', 0)
                    ->count();

        return response()->json([
            'status' => true,
            'message' => 'Marketing list retrieved successfully',
            'data' => $events,
            'dashboard' => [
                'total_events' => $totalEvents,
                'upcoming_events' => $upcomingEvents,
                'ongoing_events' => $ongoingEvents,
                'completed_events' => $completedEvents,
                'cancelled_events' => $cancelledEvents,
                'total_leads' => $totalLeads
            ]
        ], 200);
    }

    public function listMarketingCalendar(Request $request)
    {
        $query = Marketing::with(['eventTypes:id,name'])
            ->where('status', '!=', 2)
            ->where(function ($q) use ($request) {
                if ($request->filled('month') && $request->filled('year')) {
                    $q->whereYear('start_date', $request->year)
                      ->whereMonth('start_date', $request->month);
                }
            });

        $events = $query->get(['id', 'event_name', 'event_type_id', 'start_date', 'end_date',
                               'location', 'target_lead', 'status']);

        foreach ($events as $event) {
            $event->leads_count = Lead::where('marketing_event_id', $event->id)->count();
             // Status logic
            if ($event->start_date >= Carbon::today()) {
                $event->status = 'UPCOMING';
            } elseif ($event->end_date < Carbon::today()) {
                $event->status = 'COMPLETED';
            } else {
                $event->status = 'ONGOING';
            }
        }


        return response()->json([
            'status' => true,
            'message' => 'Calendar events retrieved successfully',
            'data' => $events
        ], 200);
    }

    public function addMarketing(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'event_name' => 'required|string|min:3|max:255',
            'event_type_id' => 'required|exists:event_types,id',
            'start_date' => 'required|date',
            'end_date' => 'required|date|after_or_equal:start_date',
            'location' => 'required|string|min:3|max:255',
            'target_lead' => 'nullable|integer|min:0',
        ]);
        $user = $request->user();
        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $event = Marketing::create([
                'event_name' => $request->event_name,
                'event_type_id' => $request->event_type_id,
                'start_date' => Carbon::parse($request->start_date)->format('Y-m-d'),
                'end_date' => Carbon::parse($request->end_date)->format('Y-m-d'),
                'location' => $request->location,
                'target_lead' => $request->target_lead ?? 0,
                'branch_id' => $user->branch_id ?? 1,
                'status' => 0,
                'created_by' => auth()->id() ?? 1,
                'updated_by' => auth()->id() ?? 1,
            ]);

            return response()->json([
                'status' => true,
                'message' => 'Event created successfully',
                'data' => $event->load('eventTypes')
            ], 201);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to create event: ' . $e->getMessage()
            ], 500);
        }
    }

    public function updateMarketing(Request $request, $id)
    {
        $event = Marketing::find($id);

        if (!$event) {
            return response()->json([
                'status' => false,
                'message' => 'Event not found'
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'event_name' => 'sometimes|string|min:3|max:255',
            'event_type_id' => 'sometimes|exists:event_types,id',
            'start_date' => 'sometimes|date',
            'end_date' => 'sometimes|date|after_or_equal:start_date',
            'location' => 'sometimes|string|min:3|max:255',
            'target_lead' => 'nullable|integer|min:0',
            'status' => 'sometimes|in:UPCOMING,ONGOING,COMPLETED,CANCELLED',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            // Helper function to normalize date values for comparison
            $normalizeForComparison = function($value, $field = null) {
                // Handle date fields
                if (in_array($field, ['start_date', 'end_date'])) {
                    if ($value instanceof \Carbon\Carbon) {
                        return $value->format('Y-m-d');
                    }
                    if (is_string($value)) {
                        return Carbon::parse($value)->format('Y-m-d');
                    }
                    return $value;
                }
                return $value;
            };

            // Store old data for comparison with normalized values
            $oldData = [];
            $oldData['event_name'] = $event->event_name;
            $oldData['event_type_id'] = $event->event_type_id;
            $oldData['start_date'] = $event->start_date instanceof \Carbon\Carbon
                ? $event->start_date->format('Y-m-d')
                : ($event->start_date ? Carbon::parse($event->start_date)->format('Y-m-d') : null);
            $oldData['end_date'] = $event->end_date instanceof \Carbon\Carbon
                ? $event->end_date->format('Y-m-d')
                : ($event->end_date ? Carbon::parse($event->end_date)->format('Y-m-d') : null);
            $oldData['location'] = $event->location;
            $oldData['target_lead'] = $event->target_lead;
            $oldData['status'] = $event->status;

            $updateData = [];
            $changesDetected = false;

            // Process each field with proper comparison
            if ($request->has('event_name')) {
                $newValue = $request->event_name;
                if ($oldData['event_name'] != $newValue) {
                    $updateData['event_name'] = $newValue;
                    $changesDetected = true;
                }
            }

            if ($request->has('event_type_id')) {
                $newValue = $request->event_type_id;
                if ($oldData['event_type_id'] != $newValue) {
                    $updateData['event_type_id'] = $newValue;
                    $changesDetected = true;
                }
            }

            if ($request->has('start_date')) {
                $newValue = Carbon::parse($request->start_date)->format('Y-m-d');
                if ($oldData['start_date'] != $newValue) {
                    $updateData['start_date'] = $newValue;
                    $changesDetected = true;
                }
            }

            if ($request->has('end_date')) {
                $newValue = Carbon::parse($request->end_date)->format('Y-m-d');
                if ($oldData['end_date'] != $newValue) {
                    $updateData['end_date'] = $newValue;
                    $changesDetected = true;
                }
            }

            if ($request->has('location')) {
                $newValue = $request->location;
                if ($oldData['location'] != $newValue) {
                    $updateData['location'] = $newValue;
                    $changesDetected = true;
                }
            }

            if ($request->has('target_lead')) {
                $newValue = $request->target_lead;
                if ($oldData['target_lead'] != $newValue) {
                    $updateData['target_lead'] = $newValue;
                    $changesDetected = true;
                }
            }

            if ($request->has('status')) {
                $newValue = $request->status;
                if ($oldData['status'] != $newValue) {
                    $updateData['status'] = $newValue;
                    $changesDetected = true;
                }
            }

            // Only proceed with update if there are actual changes
            if (!$changesDetected) {
                return response()->json([
                    'status' => true,
                    'message' => 'No changes detected',
                    'data' => $event->load('eventTypes')
                ], 200);
            }

            $updateData['updated_by'] = auth()->id() ?? 1;
            $event->update($updateData);

            // Log individual field changes
            foreach ($updateData as $field => $newValue) {
                // Skip updated_by field
                if ($field === 'updated_by') continue;

                $oldValue = $oldData[$field] ?? null;

                // Format values for display
                $displayOldValue = $oldValue;
                $displayNewValue = $newValue;

                // For date fields, ensure consistent formatting
                if (in_array($field, ['start_date', 'end_date'])) {
                    $displayOldValue = $oldValue ? Carbon::parse($oldValue)->format('Y-m-d') : null;
                    $displayNewValue = $newValue ? Carbon::parse($newValue)->format('Y-m-d') : null;
                }

                // Log only if values are different (double-check)
                if ($displayOldValue != $displayNewValue) {
                    $this->logEventHistory(
                        $event->id,
                        $field === 'status' ? 'status_changed' : 'updated',
                        $field,
                        $displayOldValue,
                        $displayNewValue,
                        null,
                        $field === 'status'
                            ? "Status changed from '{$displayOldValue}' to '{$displayNewValue}'"
                            : "Updated {$field} from '{$displayOldValue}' to '{$displayNewValue}'"
                    );
                }
            }

            // Refresh event with relations
            $event->refresh();

            return response()->json([
                'status' => true,
                'message' => 'Event updated successfully',
                'data' => $event->load('eventTypes')
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to update event: ' . $e->getMessage()
            ], 500);
        }
    }

    public function deleteMarketing($id)
    {
        $event = Marketing::find($id);

        if (!$event) {
            return response()->json([
                'status' => false,
                'message' => 'Event not found'
            ], 404);
        }

        try {
            // Soft delete or hard delete - here we're doing soft delete by setting status to 2
            $event->update(['status' => 'CANCELLED']);

            return response()->json([
                'status' => true,
                'message' => 'Event cancelled successfully'
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to cancel event: ' . $e->getMessage()
            ], 500);
        }
    }

    public function getEventLeads($id)
    {
        $event = Marketing::find($id);

        if (!$event) {
            return response()->json([
                'status' => false,
                'message' => 'Event not found'
            ], 404);
        }

        $leads = Lead::where('marketing_event_id', $id)
            ->with('lead')
            ->get();

        return response()->json([
            'status' => true,
            'message' => 'Event leads retrieved successfully',
            'data' => [
                'event' => $event,
                'leads' => $leads
            ]
        ], 200);
    }

    public function bulkUploadMarketing(Request $request)
    {
        try {
            $request->validate([
                'file' => 'required|file|mimes:xlsx,xls,csv|max:5120', // 5MB max
                'marketing_event_id' => 'required|exists:marketing_events,id'
            ]);

            $user = $request->user();
            $eventId = $request->marketing_event_id;

            // Check if event exists
            $event = Marketing::find($eventId);
            if (!$event) {
                return response()->json([
                    'status' => false,
                    'message' => 'Event not found'
                ], 404);
            }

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
            $headers = array_shift($rows); // Remove header row

            // Validate headers
            $requiredHeaders = ['name', 'mobile'];
            $headerErrors = [];
            foreach ($requiredHeaders as $required) {
                if (!in_array(strtolower($required), array_map('strtolower', $headers))) {
                    $headerErrors[] = $required;
                }
            }

            if (!empty($headerErrors)) {
                return response()->json([
                    'status' => false,
                    'message' => 'Missing required columns: ' . implode(', ', $headerErrors)
                ], 400);
            }

            // Map column indexes
            $headersLower = array_map('strtolower', $headers);

            $nameIndex = array_search('name', $headersLower);
            $mobileIndex = array_search('mobile', $headersLower);

            if ($nameIndex === false || $mobileIndex === false) {
                return response()->json([
                    'status' => false,
                    'message' => 'Invalid file format. Columns "name" and "mobile" are required.'
                ], 400);
            }

            $successCount = 0;
            $skippedCount = 0;
            $skippedRows = [];

            foreach ($rows as $rowIndex => $row) {
                $rowNumber = $rowIndex + 2; // +2 because of header and 0-index

                // Skip empty rows
                if (empty($row[$nameIndex]) && empty($row[$mobileIndex])) {
                    continue;
                }

                // Validate required fields
                if (empty($row[$nameIndex])) {
                    $skippedCount++;
                    $skippedRows[] = [
                        'row' => $rowNumber,
                        'reason' => 'Name is required'
                    ];
                    continue;
                }

                if (empty($row[$mobileIndex])) {
                    $skippedCount++;
                    $skippedRows[] = [
                        'row' => $rowNumber,
                        'reason' => 'Mobile number is required'
                    ];
                    continue;
                }

                $name = trim($row[$nameIndex]);
                $mobile = trim($row[$mobileIndex]);

                // Validate mobile number format (adjust regex as needed)
                // if (!preg_match('/^[0-9]{10}$/', $mobile)) {
                //     $skippedCount++;
                //     $skippedRows[] = [
                //         'row' => $rowNumber,
                //         'reason' => "Invalid mobile number: $mobile (must be 10 digits)"
                //     ];
                //     continue;
                // }

                // Check if lead with this mobile already exists
                $existingLead = Lead::where('lead_mobile', $mobile)->first();

                if ($existingLead) {

                    $skippedCount++;
                    $skippedRows[] = [
                        'row' => $rowNumber,
                        'reason' => "Lead with mobile number $mobile is already assigned to this event"
                    ];

                } else {
                    // Create new lead and assign to event
                    $lead = Lead::create([
                        'lead_name' => $name,
                        'lead_mobile' => $mobile,
                        'branch_id' => $user->branch_id,
                        'created_by' => $user->staff_id,
                        // 'source' => 'bulk_upload',
                        'marketing_event_id' => $eventId,
                        'assigned_by' => $user->staff_id,
                    ]);

                    $successCount++;
                }
            }
             $this->logEventHistory(
                $eventId,
                'bulk_upload',
                null,
                null,
                null,
                [
                    'success_count' => $successCount,
                    'skipped_count' => $skippedCount,
                    'skipped_rows' => $skippedRows
                ],
                "Bulk uploaded leads from Excel file"
            );

            return response()->json([
                'status' => true,
                'message' => "Successfully added $successCount leads. Skipped $skippedCount entries.",
                'data' => [
                    'success_count' => $successCount,
                    'skipped_count' => $skippedCount,
                    'skipped_rows'  => $skippedRows,
                    'event_id'      => $eventId,
                    'event_name'    => $event->event_name
                ]
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'An error occurred while processing the file: ' . $e->getMessage()
            ], 500);
        }
    }

    public function getEventHistory($id)
    {
        $event = Marketing::with(['histories.changer'])->find($id);

        if (!$event) {
            return response()->json([
                'status' => false,
                'message' => 'Event not found'
            ], 404);
        }

        // Format timeline field names
        $timeline = collect($event->timeline)->map(function ($item) {

            // Convert: start_date → Start Date
            $item['field_name'] = ucwords(str_replace('_', ' ', $item['field_name']));

            // Optional: also update title
            $item['title'] = str_replace(
                $item['field_name'],
                $item['field_name'],
                ucwords(str_replace('_', ' ', $item['title']))
            );

            return $item;
        });

        return response()->json([
            'status' => true,
            'data' => [
                'event' => $event,
                'timeline' => $timeline
            ]
        ]);
    }

    public function updateMarketingCount(Request $request)
    {
        try {
            // Validate the request
            $request->validate([
                'event_id' => 'required|exists:marketing_events,id',
                'lead_count' => 'required|integer|min:1|max:10000'
            ]);

            // Find the event
            $event = Marketing::find($request->event_id);

            if (!$event) {
                return response()->json([
                    'status' => false,
                    'message' => 'Event not found'
                ], 404);
            }

            // Store old values for logging
            $oldLeadCount = $event->lead_count;

            // Update lead count (add to existing count)
            $additionalCount = $request->lead_count;
            $event->lead_count = $oldLeadCount + $additionalCount;
            $event->save();

            // Log the event history
            $this->logEventHistory(
                $event->id,
                'lead_update',
                null,
                $additionalCount,  // success_count
                0,                 // skipped_count
                [
                    'added_count' => $additionalCount,
                    'previous_lead_count' => $oldLeadCount,
                    'new_lead_count' => $event->lead_count,
                    'updated_by' => auth()->id(),
                    'updated_by_name' => auth()->user()->name ?? 'System'
                ],
                "Marketing leads count updated: Added {$additionalCount} leads"
            );

            return response()->json([
                'status' => true,
                'message' => 'Lead count updated successfully',
                'data' => [
                    'event' => $event,
                    'added_count' => $additionalCount,
                    'previous_total' => $oldLeadCount,
                    'new_total' => $event->lead_count
                ]
            ]);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'status' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            \Log::error('Failed to update marketing count: ' . $e->getMessage());
            return response()->json([
                'status' => false,
                'message' => 'Failed to update lead count: ' . $e->getMessage()
            ], 500);
        }
    }


}
