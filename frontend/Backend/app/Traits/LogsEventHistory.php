<?php
// app/Traits/LogsEventHistory.php

namespace App\Traits;

use App\Models\MarketingEventHistory;

trait LogsEventHistory
{
    protected function logEventHistory($eventId, $action, $fieldName = null, $oldValue = null, $newValue = null, $additionalData = null, $description = null)
    {
        return MarketingEventHistory::create([
            'marketing_event_id' => $eventId,
            'changed_by' => auth()->user()->staff_id ?? 1,
            'field_name' => $fieldName,
            'old_value' => $oldValue,
            'new_value' => $newValue,
            'action' => $action,
            'description' => $description,
            'additional_data' => $additionalData,
        ]);
    }

    protected function logUpdateChanges($event, $oldData, $newData)
    {
        $changes = [];

        foreach ($newData as $field => $newValue) {
            if (isset($oldData[$field]) && $oldData[$field] != $newValue) {
                $changes[] = [
                    'field' => $field,
                    'old' => $oldData[$field],
                    'new' => $newValue
                ];
            }
        }

        foreach ($changes as $change) {
            $this->logEventHistory(
                $event->id,
                'updated',
                $change['field'],
                $change['old'],
                $change['new'],
                null,
                "Updated {$change['field']}"
            );
        }

        return count($changes);
    }
}
