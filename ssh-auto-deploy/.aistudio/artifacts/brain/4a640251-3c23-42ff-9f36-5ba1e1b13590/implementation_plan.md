# Implementation Plan - Billing History Categorization & Accordion Redesign

## User Request
- Split billing history list into three categories using collapsible accordion groups on one page:
  1. Bills that happened on the current/selected billing date.
  2. Customers who didn't buy on the current billing date and have pending payment.
  3. Customers who didn't buy on the current billing date and completed all payment.
- Enhance UI for clean, professional presentation.

## Proposed Changes

### 1. `BillingHistoryLedgerView.tsx`
- Refactor the list view into three distinct collapsible accordion sections:
  - **Section 1: Current Billing Date Dispatches** (Filtered by the active/selected billing date or latest date).
  - **Section 2: Outstanding Balance (No Recent Purchase & Pending Payment)** (Sales from prior dates where `pendingAmount > 0` and no sale on the current billing date).
  - **Section 3: Settled History (No Recent Purchase & Fully Paid)** (Sales from prior dates where `pendingAmount === 0` and no sale on the current billing date).
- Add collapsible accordion headers with badge counts and summary totals (nuts count, net receivable, pending amount) for each section.
- Provide quick actions (Print Challan, Record Payment) directly within each section.

## Verification Plan
- Compile and lint applet (`compile_applet`, `lint_applet`) to ensure zero errors.
- Verify accordion expand/collapse interactions and data filtering logic across the three groups.
