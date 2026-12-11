<?php


namespace App\Traits;

use App\Models\LeadHistory;

trait LogsLeadHistory
{
    protected function logLeadHistory($leadId, $action, $source = null, $oldValue = null, $newValue = null, $additionalData = null, $description = null)
    {
        return LeadHistory::create([
            'lead_id' => $leadId,
            'action' => $action,
            'source' => $source,
            'old_value' => $oldValue,
            'new_value' => $newValue,
            'additional_data' => $additionalData,
            'description' => $description,
            'performed_by' => auth()->user()->staff_id ?? 1,
            'performed_at' => now()
        ]);
    }


}
