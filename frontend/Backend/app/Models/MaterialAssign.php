<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class MaterialAssign extends Model
{
    use HasFactory;

    protected $table = "material_assign";
    protected $primaryKey = 'id';

    protected $fillable = [
        'branch_id',
        'student_id',
        'material_id',
        'material_stock_id',
        'created_by',
        'updated_by',
        'status',
    ];

    protected $casts = [
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    // Relationships
    public function student()
    {
        return $this->belongsTo(Student::class, 'student_id');
    }

    public function branch()
    {
        return $this->belongsTo(Branch::class, 'branch_id');
    }

    public function material()
    {
        return $this->belongsTo(MaterialKit::class, 'material_id');
    }

    public function materialStock()
    {
        return $this->belongsTo(MaterialStock::class, 'material_stock_id');
    }

    public function createdBy()
    {
        return $this->belongsTo(Staff::class, 'created_by');
    }

    public function updatedBy()
    {
        return $this->belongsTo(Staff::class, 'updated_by');
    }

    // Scopes
    public function scopeAssigned($query)
    {
        return $query->where('status', 'assigned');
    }

    public function scopeReturned($query)
    {
        return $query->where('status', 'returned');
    }
}
