# Implementation Plan - Dynamic Empty Product Columns for New Vendors

## Proposed Changes

### 1. Vendor Selection & Product Columns Initialization (`SalesAllocationMatrix.tsx`)
- When a new vendor is added or selected (via `handleConfirmVendor` or `handleSelectVendorCard`), initialize `products` to `[]` (empty product columns) in addition to empty customer rows (`rows: []`).
- Provide an intuitive prompt / empty state when there are no product columns yet, inviting the user to click "+ Add Grade" to add product types dynamically based on availability.

## Verification Plan

### Automated Tests
- Run `compile_applet` and `lint_applet` to ensure TypeScript compilation and linter pass with zero errors.

### Manual Verification
- Add a new vendor and verify that both customer rows and product columns start completely empty, and test adding product columns dynamically.
