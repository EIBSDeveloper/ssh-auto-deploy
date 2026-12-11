<?php
// app/Traits/StockManagementTrait.php

namespace App\Traits;

use App\Models\StockTransaction;
use App\Models\MaterialStock;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

trait StockManagementTrait
{
    /**
     * Update stock with transaction tracking
     */
    protected function updateStockWithTransaction(
        $materialStockId,
        $quantityChange,
        $referenceType,
        $referenceId = null,
        $reason = null,
        $branchId = null,
        $userId = null
    ) {
        DB::beginTransaction();

        try {
            $materialStock = MaterialStock::lockForUpdate()->find($materialStockId);

            if (!$materialStock) {
                throw new \Exception('Material stock not found');
            }

            $previousQuantity = $materialStock->stock_count ?? 0;
            $newQuantity = $previousQuantity + $quantityChange;

            // Validate stock
            if ($quantityChange < 0 && $newQuantity < 0) {
                throw new \Exception('Insufficient stock. Current: ' . $previousQuantity . ', Requested: ' . abs($quantityChange));
            }

            // Update stock count
            $materialStock->stock_count = $newQuantity;
            $materialStock->save();

            // Create transaction record
            StockTransaction::create([
                'material_stock_id' => $materialStockId,
                'reference_type' => $referenceType,
                'reference_id' => $referenceId,
                'previous_quantity' => $previousQuantity,
                'quantity_change' => $quantityChange,
                'new_quantity' => $newQuantity,
                'transaction_type' => $quantityChange >= 0 ? 'IN' : 'OUT',
                'reason' => $reason,
                'created_by' => $userId ?? auth()->user()?->staff_id,
                'branch_id' => $branchId ?? $materialStock->branch_id ?? auth()->user()?->branch_id
            ]);

            DB::commit();

            return [
                'success' => true,
                'material_stock' => $materialStock,
                'previous_quantity' => $previousQuantity,
                'new_quantity' => $newQuantity,
                'quantity_change' => $quantityChange
            ];

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Stock update failed: ' . $e->getMessage());
            throw $e;
        }
    }

    /**
     * Stock IN (Increase stock)
     */
    protected function stockIn($materialStockId, $quantity, $referenceType, $referenceId = null, $reason = null)
    {
        if ($quantity <= 0) {
            throw new \Exception('Quantity must be greater than 0');
        }

        return $this->updateStockWithTransaction(
            $materialStockId,
            $quantity,
            $referenceType,
            $referenceId,
            $reason ?? 'Stock IN - ' . $referenceType
        );
    }

    /**
     * Stock OUT (Decrease stock)
     */
    protected function stockOut($materialStockId, $quantity, $referenceType, $referenceId = null, $reason = null)
    {
        if ($quantity <= 0) {
            throw new \Exception('Quantity must be greater than 0');
        }

        return $this->updateStockWithTransaction(
            $materialStockId,
            -$quantity,
            $referenceType,
            $referenceId,
            $reason ?? 'Stock OUT - ' . $referenceType
        );
    }
}
