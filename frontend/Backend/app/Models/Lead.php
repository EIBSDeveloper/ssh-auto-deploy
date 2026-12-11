<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
class Lead extends Model
{
    use HasFactory;

    protected $table = "leads";

    protected $fillable = [
        'marketing_event_id',
        'contact_type_id',
        'course_ids',
        'branch_id',
        'lead_name',
        'lead_mobile',
        'lead_email',
        'lead_value',
        'lead_priority',
        'lead_source_id',
        'assign_to',
        'insta_id',
        'address',
        'qualification',
        'status',  // 0 new 1 inactive 2 delete 3 Contacted 4 interested 5 converted 6 Follow-up 7 Lost
        'sub_status',
        'updated_by',
        'created_by',
    ];

    protected $casts = [
        'course_ids' => 'array',
    ];
    public function branch()
    {
        return $this->belongsTo(Branch::class, 'branch_id', 'id');
    }
    public function marketingEvent()
    {
        return $this->belongsTo(Marketing::class, 'marketing_event_id');
    }
     public function leadSource()
    {
        return $this->belongsTo(LeadSource::class, 'lead_source_id');
    }
     public function assignStaff()
    {
        return $this->belongsTo(Staff::class, 'assign_to');
    }
        public function histories(): HasMany
    {
        return $this->hasMany(LeadHistory::class);
    }

     // Add sub_status options as constant
    const SUB_STATUS_WALKIN = 'Walkin';
    const SUB_STATUS_NORMAL = 'Normal';

    // Get all sub status options
    public static function getSubStatusOptions()
    {
        return [
            self::SUB_STATUS_WALKIN => 'Walkin',
            self::SUB_STATUS_NORMAL => 'Normal',
        ];
    }

    // Accessor for sub status badge color
    public function getSubStatusBadgeColorAttribute()
    {
        return match($this->sub_status) {
            'Walkin' => 'success',
            'Normal' => 'info',
            default => 'secondary'
        };
    }
    
    public function getCourseNamesAttribute()
    {
        if (!$this->course_ids) {
            return [];
        }
 
        $ids = is_array($this->course_ids)
            ? $this->course_ids
            : json_decode($this->course_ids, true);
 
        return Course::whereIn('id', $ids)
            ->pluck('course_name')
            ->toArray();
    }

}
