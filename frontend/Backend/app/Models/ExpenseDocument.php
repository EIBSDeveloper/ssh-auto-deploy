<?php
// app/Models/ExpenseDocument.php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class ExpenseDocument extends Model
{
    use HasFactory;

    protected $table = 'expense_documents';
    protected $primaryKey = 'id';

    protected $appends = ['document_url'];

    protected $fillable = [
        'expense_id',
        'document_name',
        'document_path',
        'document_type',
        'file_size',
        'uploaded_by',
        'is_primary' // To mark which document is the main one (for backward compatibility)
    ];

    protected $casts = [
        'file_size' => 'integer',
        'is_primary' => 'boolean'
    ];

    public function expense()
    {
        return $this->belongsTo(Expense::class);
    }

    public function getDocumentUrlAttribute()
    {
        if ($this->document_path && Storage::disk('public')->exists($this->document_path)) {
            return asset('storage/' . $this->document_path);
        }
        return null;
    }
}




// CREATE TABLE expense_documents (id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,

// expense_id BIGINT UNSIGNED NOT NULL,

// document_name VARCHAR(255) NOT NULL,
// document_path VARCHAR(255) NOT NULL,
// document_type VARCHAR(50) NOT NULL,
// file_size INT NULL,

// uploaded_by BIGINT UNSIGNED NULL,

// is_primary BOOLEAN NOT NULL DEFAULT FALSE,

// created_at TIMESTAMP NULL DEFAULT NULL,
// updated_at TIMESTAMP NULL DEFAULT NULL,

// PRIMARY KEY (id),

// INDEX expense_documents_expense_id_index (expense_id),
// INDEX expense_documents_is_primary_index (is_primary),

// CONSTRAINT expense_documents_expense_id_foreign
//     FOREIGN KEY (expense_id)
//     REFERENCES expenses(id)
//     ON DELETE CASCADE

// );
