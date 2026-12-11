<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class MaterialStock extends Model
{
  use HasFactory;
  public $table      = "material_stock";
  public $primaryKey = 'id';
  protected $fillable = [
    'name',
    'branch_id',
    'category_id',
    'quantity',
    'unit_id',
    'cost',
    'stock_count',
    'min_stock',
    'supplier_id',
    'description',
    'created_by',
    'updated_by',
    'status',
  ];

    public function supplier()
    {
        return $this->belongsTo(Supplier::class, 'supplier_id', 'id');
    }
     public function unit()
    {
        return $this->belongsTo(Unit::class, 'unit_id', 'id');
    }
     public function category()
    {
        return $this->belongsTo(CourseCategeory::class, 'category_id', 'id');
    }

     public function transactions()
    {
        return $this->hasMany(StockTransaction::class, 'material_stock_id');
    }

    public function getCurrentStockAttribute()
    {
        return $this->stock_count ?? 0;
    }
}
