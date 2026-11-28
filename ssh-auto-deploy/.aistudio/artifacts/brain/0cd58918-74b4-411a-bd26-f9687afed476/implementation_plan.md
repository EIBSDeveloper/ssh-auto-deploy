# Vendor Advance Management & Auto-Reflecting Previous Pending Balance (Completed)

Enables Mandi administrators to disburse cash or bank advances to coconut vendors, tracks advances chronologically in the vendor's ledger, and automatically calculates and reflects previous pending dues (both bill balances and advances) when creating new purchase entries.

### User Review & Critical Decisions

> [!IMPORTANT]
> The following product decisions were confirmed during the interactive clarification phase:

- **Confirmed Decision 1 (Advance Entry Locations)**: The action to issue and record vendor advances will be accessible in two primary places:
  1. As a prominent quick action button in the **Purchases Sheet** header (`+ முன்பணம் வழங்கல் / Give Advance`).
  2. Inside the **Vendors Directory & Ledger Statement** view (both on individual vendor directory cards and at the top of the vendor's account statement).
- **Confirmed Decision 2 (Auto-Filling Previous Pending in Bills)**: When selecting a vendor in the **New Purchase Entry** modal, the system will automatically calculate the vendor's total outstanding position (unsettled bill amounts and active advances) and auto-fill `முன்பாக்கி` (Previous Due) / `முன் இருப்பு` (Advance Balance) directly into the bill calculation grid.

---

### 1. Overview & Core Concept

In agricultural mandi operations, grove owners (farmers/vendors) frequently request advances before or between harvest cycles for tree maintenance, irrigation, or labor. Currently, the mandi system only logs harvest bills and post-sale settlements.

This feature introduces:
1. **Vendor Advance Disbursement Workflow**: A dedicated modal to record advance payments given to vendors with payment mode (Cash, UPI, NEFT, Cheque), date, reference number, and notes.
2. **Comprehensive Vendor Ledger Statement**: A unified timeline of all financial transactions—harvest bills, payments, and advance disbursements—showing running balances and net outstanding positions.
3. **Auto-Populating Previous Pending in New Bills**: When generating a new purchase bill, selecting a farmer automatically inspects their historical ledger, retrieves outstanding bill dues and unrecovered advances, and populates the paper bill's `முன்பாக்கி` (Previous Due) or `முன் இருப்பு` (Previous Balance) fields, recalculating the final `பாக்கி / இருப்பு` (Remaining Due) in real time.

---

### 2. User Experience & Visual Design

#### Key User Flows

```
[ Purchases Sheet / Vendor Ledger ]
                │
                ▼ Click "+ முன்பணம் வழங்கல் / Give Advance"
┌────────────────────────────────────────────────────────┐
│         Vendor Advance Modal (முன்பணம் பதிவு)          │
│  - Select Farmer (or pre-selected)                     │
│  - Amount (₹), Date, Payment Mode, Ref / Notes        │
└────────────────────────────────────────────────────────┘
                │
                ▼ Submit
┌────────────────────────────────────────────────────────┐
│  - Updates Vendor Ledger (adds debit row)              │
│  - Updates Vendor Advance Held & Outstanding Balance   │
└────────────────────────────────────────────────────────┘
                │
                ▼ User opens "+ New Purchase Entry"
┌────────────────────────────────────────────────────────┐
│        New Purchase Entry Modal (Tamil Bill)          │
│  - User selects Farmer                                 │
│  - System checks previous pending bills & advances     │
│  - Auto-fills "முன்பாக்கி" (Previous Pending) /       │
│    "முன் இருப்பு" (Advance Held)                       │
│  - Displays summary info banner with net balance      │
│  - Recalculates "மீதம் / இருப்பு" & "பாக்கி / இருப்பு"│
└────────────────────────────────────────────────────────┘
```

#### Visual Identity & Theme
- **Color Palette**: Mandi Emerald (`#064e3b`, `#009b63`) for active growth, Amber (`#b45309`, `#78350f`) for pending dues and advance disbursements, Slate (`#0f172a`, `#475569`) for clear contrast.
- **Typography**: Dual bilingual typography with `Noto Sans Tamil` for traditional mandi terms (`முன்பணம்`, `முன்பாக்கி`, `முன் இருப்பு`, `மீதம்`, `பாக்கி`) and `JetBrains Mono` for currency figures and mathematical equations.
- **Zero-Pill Discipline**: Status and metadata indicators rendered as clean unboxed typographic elements with dot separators (`·`) rather than garish colored bubble capsules.
- **Interactive Feedback**:
  - Live recalculation of bill net amounts upon changing line items or auto-filling previous balances.
  - Informative Tamil ledger banner within the purchase entry modal indicating previous bill balance vs. advance balance.

---

### 3. Key Product Decisions & Trade-Offs

- **Decision 1: Explicit `VendorAdvance` Data Model vs. Implicit Counter**
  - *Chosen Approach*: Store advance payments as distinct transaction records (`VendorAdvance` with id, vendorId, date, amount, paymentMode, referenceNo, notes) rather than just incrementing a single number on the vendor profile.
  - *Why*: Allows full auditability in the vendor's ledger statement showing exactly when, how, and why each advance was paid.
  - *Alternatives Considered*: Storing only an `advanceHeld` number on the vendor object, which would lose historical dates and payment mode details.

- **Decision 2: Automatic vs. Manual Deduction of Advances in Bills**
  - *Chosen Approach*: Auto-fill `முன்பாக்கி` (or `முன் இருப்பு`) upon vendor selection, while keeping the input field editable by the admin.
  - *Why*: Gives complete automation for speed while preserving manual override flexibility if the admin agrees to collect only a partial amount during a particular harvest.

---

### 4. Technical Architecture & Data Strategy

#### Architecture & Component Diagram

```
┌───────────────────────────────────────────────────────────────────────────────┐
│                                   App.tsx                                     │
│  - vendors: Vendor[]                                                          │
│  - purchases: PurchaseEntry[]                                                 │
│  - vendorAdvances: VendorAdvance[]                                            │
│  - onRecordVendorAdvance(vendorId, amount, date, mode, ref, notes)            │
└───────────────────────┬───────────────────────────────┬───────────────────────┘
                        │                               │
        ┌───────────────┴──────────────┐ ┌──────────────┴──────────────┐
        ▼                              ▼ ▼                             ▼
┌─────────────────────────┐  ┌──────────────────┐  ┌───────────────────────────┐
│     PurchasesSheet      │  │  VendorAdvance   │  │   VendorsDirectoryView    │
│  - Top quick-action     │  │      Modal       │  │  - Directory cards        │
│    for "+ Give Advance" │  │  (Advance Form)  │  │  - Full ledger statement  │
└─────────────────────────┘  └──────────────────┘  │    (purchases + advances) │
                                                   └───────────────────────────┘
                                                                 │
                                                                 ▼
                                                   ┌───────────────────────────┐
                                                   │    NewPurchaseModal       │
                                                   │  - Vendor selection event │
                                                   │  - Auto-fetch ledger dues │
                                                   │  - Auto-fill முன்பாக்கி   │
                                                   └───────────────────────────┘
```

#### Data Model Extensions

1. **`VendorAdvance` Interface** (`src/types/index.ts`):
   ```typescript
   export interface VendorAdvance {
     id: string;
     vendorId: string;
     date: string;
     amount: number;
     paymentMode: 'CASH' | 'NEFT' | 'UPI' | 'CHEQUE';
     referenceNo?: string;
     notes?: string;
     createdAt: string;
   }
   ```

2. **Ledger Statement Row Polymorphism**:
   The vendor ledger merges `PurchaseEntry` records and `VendorAdvance` records chronologically, computing a running debit/credit balance.

3. **New Purchase Auto-Calculation**:
   ```typescript
   const previousUnpaidBills = purchases
     .filter((p) => p.vendorId === selectedVendorId && p.id !== currentEditingId)
     .reduce((sum, p) => sum + (p.pendingAmount || 0), 0);

   const totalAdvancesGiven = vendorAdvances
     .filter((a) => a.vendorId === selectedVendorId)
     .reduce((sum, a) => sum + a.amount, 0);

   // Net previous pending owed by vendor or mandi
   const netPreviousPending = previousUnpaidBills + totalAdvancesGiven;
   ```

---

### 5. Step-by-Step Implementation Strategy

1. **Type Definitions & Mock Data**:
   - Add `VendorAdvance` interface to `src/types/index.ts`.
   - Add initial sample advances in `src/data/mockData.ts` to reflect realistic grower accounts.
2. **New `VendorAdvanceModal.tsx` Component**:
   - Create clean, accessible modal with bilingual labels (Tamil primary, English secondary).
   - Form fields: Farmer selection dropdown, Date, Amount (₹), Payment Mode (Cash, UPI, NEFT, Cheque), Notes / Reason.
3. **Integrate into `VendorsDirectoryView.tsx`**:
   - Add "+ முன்பணம் வழங்கல் (+ Advance)" button on vendor cards and inside the individual ledger statement.
   - Update the ledger table to interleave advances with purchase entries chronologically, showing debit/credit flows and running balances.
4. **Integrate into `PurchasesSheet.tsx`**:
   - Add "+ முன்பணம் வழங்கல்" button to the top action header alongside "+ New Purchase Entry".
5. **Update `NewPurchaseModal.tsx`**:
   - When a vendor is selected or changes, compute that vendor's previous pending bill balance and advances.
   - Auto-populate `munBaaki` (முன்பாக்கி) and `munIruppu` (முன் இருப்பு).
   - Show a clear summary banner: `விவசாயி முந்தைய இருப்பு & நிலுவை கணக்கு` (Previous Ledger Summary).
6. **Verification & Build**:
   - Run compilation and linting to ensure zero TypeScript errors.
   - Verify calculation edge cases and test end-to-end ledger transitions.
