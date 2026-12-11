<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Marketing extends Model
{
    use HasFactory;

    protected $table = "marketing_events";
    protected $primaryKey = 'id';

    protected $fillable = [
        'branch_id',
        'event_name',
        'event_type_id',
        'start_date',
        'end_date',
        'location',
        'target_lead',
        'lead_count',
        'created_by',
        'updated_by',
        'status',
    ];

    protected $casts = [
        'start_date' => 'date',
        'end_date' => 'date',
    ];

    public function eventTypes()
    {
        return $this->belongsTo(EventType::class, 'event_type_id');
    }

    public function branch()
    {
        return $this->belongsTo(Branch::class, 'branch_id');
    }

    public function leads()
    {
        return $this->hasMany(Lead::class, 'marketing_event_id');
    }

    public function createdBy()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function updatedBy()
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    public function histories(): HasMany
    {
        return $this->hasMany(MarketingEventHistory::class, 'marketing_event_id');
    }

    public function getTimelineAttribute()
    {
        return $this->histories()
            ->with('changer')
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function ($history) {
                return [
                    'date' => $history->created_at->format('M d, Y h:i A'),
                    'title' => $this->formatTimelineTitle($history),
                    'subtitle' => $this->formatTimelineSubtitle($history),
                    'action' => $history->action,
                    'changed_by' => $history->changer->name ?? 'System',
                    'field_name' => $history->field_name,
                    'old_value' => $history->old_value,
                    'new_value' => $history->new_value,
                ];
            });
    }

    private function formatTimelineTitle($history): string
    {
        $changer = $history->changer->name ?? 'System';

        switch ($history->action) {
            case 'created':
                return "Event created by {$changer}";
            case 'updated':
                return "Field '{$history->field_name}' updated by {$changer}";
            case 'status_changed':
                return "Status changed from '{$history->old_value}' to '{$history->new_value}' by {$changer}";
            case 'lead_added':
                return "Leads added to event by {$changer}";
            case 'lead_removed':
                return "Leads removed from event by {$changer}";
            case 'bulk_upload':
                return "Bulk lead upload by {$changer}";
            default:
                return $history->description ?? "Event updated by {$changer}";
        }
    }

    private function formatTimelineSubtitle($history): string
    {
        if ($history->action === 'bulk_upload' && $history->additional_data) {
            $data = $history->additional_data;
            return "Added: {$data['success_count']} leads | Skipped: {$data['skipped_count']} leads";
        }

        if ($history->action === 'lead_added' && $history->additional_data) {
            $data = $history->additional_data;
            return "Added {$data['count']} lead(s) to this event";
        }

        if ($history->action === 'updated') {
            return "Changed from: {$history->old_value} → to: {$history->new_value}";
        }

        return $history->description ?? '';
    }
}
