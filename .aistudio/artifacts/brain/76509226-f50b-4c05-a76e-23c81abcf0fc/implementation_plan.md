# Implementation Plan - Billing History Matrix Redesign

## User Request
"remove the filter for purchase vendor in billing history - it should be same as the billing if 31st october two vendors it should show the two vendors tabs, and if it 3 vendors in 30th october it should be 3 vendors."

## Proposed Changes

### 1. Update `SalesAllocationMatrix.tsx` to support `isHistoryMode?: boolean` (or read-only mode)
- Add `isHistoryMode` prop.
- When `isHistoryMode={true}`, the matrix displays the saved sales dispatches for the selected date and vendor in the exact grid format as Billing, with locked/read-only cells, Challan print buttons, and without the "Sales Closed" action button.
- Vendor tabs at the top automatically sync with the selected date's purchases (e.g. 2 vendors on Oct 31, 3 vendors on Oct 30).

### 2. Update `SalesManagementView.tsx`
- In `salesMode === 'dispatches'`, render `<SalesAllocationMatrix isHistoryMode={true} ... />` instead of the separate table.
- This guarantees 100% identical visual layout and workflow between Billing and Billing History.

## Verification Plan
- Run `compile_applet` and `lint_applet` to verify compilation and type safety.
