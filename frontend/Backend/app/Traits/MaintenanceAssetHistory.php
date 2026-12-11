<?php

namespace App\Traits;

use App\Models\MaintenanceHistory;
use Illuminate\Support\Facades\Auth;

trait MaintenanceAssetHistory
{

    public function addMaintenanceHistory($assetId, $action, $fieldName = null, $oldValue = null, $newValue = null, $reason = null)
    {
        $user = Auth::user();

        MaintenanceHistory::create([
            'asset_id' => $assetId,
            'changed_by' => $user ? $user->staff_id : null,
            'action' => $action,
            'field_name' => $fieldName,
            'old_value' => $oldValue,
            'new_value' => $newValue,
            'reason' => $reason,
            'branch_id' => $user ? $user->branch_id : null,
            'created_at' => now()
        ]);
    }

    /**
     * Get maintenance history for an asset
     *
     * @param int $assetId
     * @param int $limit
     * @return \Illuminate\Database\Eloquent\Collection
     */
    public function getMaintenanceHistory($assetId, $limit = 50)
    {
        return MaintenanceHistory::with('changedBy')
            ->where('asset_id', $assetId)
            ->orderBy('created_at', 'desc')
            ->limit($limit)
            ->get();
    }

    /**
     * Log status change
     *
     * @param int $assetId
     * @param int $oldStatus
     * @param int $newStatus
     * @param string|null $reason
     * @return void
     */
    public function logStatusChange($assetId, $oldStatus, $newStatus, $reason = null)
    {
        $statusMap = [
            0 => 'Working',
            1 => 'Under Maintenance',
            2 => 'Deleted',
            3 => 'Scrapped'
        ];

        $oldStatusText = $statusMap[$oldStatus] ?? 'Unknown';
        $newStatusText = $statusMap[$newStatus] ?? 'Unknown';

        $action = "Status changed from {$oldStatusText} to {$newStatusText}";

        $this->addMaintenanceHistory(
            $assetId,
            $action,
            'status',
            $oldStatusText,
            $newStatusText,
            $reason
        );
    }

    /**
     * Log field update
     *
     * @param int $assetId
     * @param string $fieldName
     * @param mixed $oldValue
     * @param mixed $newValue
     * @return void
     */
    public function logFieldUpdate($assetId, $fieldName, $oldValue, $newValue)
    {
        if ($oldValue != $newValue) {
            $action = "Updated {$fieldName}";
            $this->addMaintenanceHistory(
                $assetId,
                $action,
                $fieldName,
                $oldValue,
                $newValue
            );
        }
    }
}
