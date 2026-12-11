<?php
// app/Models/Expense.php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class Expense extends Model
{
    use HasFactory;

    public $table = "expenses";
    public $primaryKey = 'id';

    protected $appends = ['document_url', 'all_documents'];

    protected $fillable = [
        'branch_id',
        'expense_name',
        'category',
        'amount',
        'date',
        'description',
        'document',      // Keep for backward compatibility
        'document_name', // Keep for backward compatibility
        'created_by',
        'updated_by',
        'status',
    ];

    // Relationship to multiple documents
    public function documents()
    {
        return $this->hasMany(ExpenseDocument::class);
    }

    // Get all documents (including legacy single document)
    public function getAllDocumentsAttribute()
    {
        $docs = $this->documents()->get()->toArray();

        // If there's a legacy document and it's not in the new table, add it
        if ($this->document && !$this->documents()->where('document_path', $this->document)->exists()) {
            $legacyDoc = [
                'id' => 0, // Temporary ID for legacy
                'expense_id' => $this->id,
                'document_name' => $this->document_name ?? 'Document',
                'document_path' => $this->document,
                'document_type' => pathinfo($this->document, PATHINFO_EXTENSION),
                'file_size' => 0,
                'is_primary' => true,
                'document_url' => $this->document_url,
                'is_legacy' => true // Flag to identify legacy documents
            ];
            array_unshift($docs, $legacyDoc);
        }

        return $docs;
    }

    // Keep legacy document URL accessor
    public function getDocumentUrlAttribute()
    {
        if ($this->document && Storage::disk('public')->exists($this->document)) {
            return asset('storage/' . $this->document);
        }
        return null;
    }

    // Helper to migrate legacy document to new system
    public function migrateLegacyDocument()
    {
        if ($this->document && !$this->documents()->where('document_path', $this->document)->exists()) {
            return ExpenseDocument::create([
                'expense_id' => $this->id,
                'document_name' => $this->document_name ?? 'Document',
                'document_path' => $this->document,
                'document_type' => pathinfo($this->document, PATHINFO_EXTENSION),
                'file_size' => Storage::disk('public')->exists($this->document)
                    ? Storage::disk('public')->size($this->document)
                    : 0,
                'uploaded_by' => $this->created_by,
                'is_primary' => true
            ]);
        }
        return null;
    }
}



