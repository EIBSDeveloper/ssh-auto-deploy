# Implementation Plan - Sales to Purchase Workflow (Nilai 1 Integration)

## Objective
Automatically generate unbilled draft purchase entries in Purchase Management whenever a new sale dispatch is created in Sales Billing. Admin can review these pending entries in the Purchases Sheet and convert/generate the final purchase bills.

## Proposed Changes

### 1. Data Flow & State (`App.tsx`)
- When `handleSaveSale` or `handleSaveBatchSales` runs in `App.tsx`:
  - Automatically create a corresponding draft `PurchaseEntry` (with `entryStatus: 'DRAFT'` or a special pending state, e.g. linked to sale ID or vehicle).
  - Populate vendor name and location based on dispatch details or default vendor.
  - Auto-calculate gross amount, quantities, commission, and net payable from the sale dispatch.
  - Add this draft entry to `purchases`.

### 2. Purchases Sheet (`PurchasesSheet.tsx`)
- Add a dedicated section or tab in Purchases Sheet: **"Pending Sales Dispatches / Unbilled Draft Purchases (Nilai 1)"**.
- Display draft purchase entries generated from sales dispatches with clear action button: **"Open & Generate Final Purchase Bill"**.
- Allow admin to review, edit, and submit the draft purchase entry to lock it as a confirmed purchase bill.

### 3. New Purchase Modal (`NewPurchaseModal.tsx`)
- Support opening the modal pre-filled with draft data from a sale dispatch so the admin can review and finalize the purchase bill with one click.

## Verification Plan
1. Compile and lint the app (`compile_applet`, `lint_applet`).
2. Test sales creation -> Verify that a corresponding draft purchase entry appears in Purchase Management (Purchases Sheet).
3. Test admin review and final bill generation in Purchases Sheet.
