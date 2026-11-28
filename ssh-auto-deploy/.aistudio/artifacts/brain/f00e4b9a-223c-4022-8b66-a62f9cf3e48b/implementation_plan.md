# Implementation Plan - Redesign Sales History with Allocation Matrix UI

## User Request
"redesign the sales history, the ui should be same as allocation matrix with the vendor names and sales"

## Proposed Changes

### `src/components/SalesManagementView.tsx` (Sales History mode)
- Redesign the Sales History view (`salesMode === 'dispatches'`) to mirror the **Allocation Matrix** UI:
  1. **Top Section**: Purchase Vendor header and cards (showing vendor names associated with dispatches).
  2. **Table Section**: A matrix table matching the Allocation Matrix style:
     - Coconut grade / product columns (Product 1, Product 2, Product 3, etc.) with standard benchmark rates.
     - Customer / Buyer rows showing quantities and rates per product grade, plus Vendor Name column/badge, total nuts, and total amount.
     - Column and grand total footers.
  3. **Summary Card**: Gross total quantity, subtotal, taxes, and grand total matching the allocation matrix summary card.

## Verification Plan
- Compile applet with `compile_applet`.
- Verify no TypeScript or lint errors.
