# Fix Weekly Roster Client Mapping & Recurring Day Synchronization

Resolve the issue where assigned client details from the Daily Roster do not render in the Weekly Roster cells by expanding booking recurrence rules, synchronizing date matching, and ensuring robust live rendering.

## User Review & Critical Decisions

> [!IMPORTANT]
> Based on your feedback in Phase 1, we have aligned on the following core behaviors:

- **Confirmed Decision 1**: Mapping occurs in the **Daily Roster** when assigning an employee via the employee dropdown for a work order.
- **Confirmed Decision 2**: When mapped to an employee, the client assignment will automatically display across **all matching recurring days of the week** (e.g., if set to Daily, or Weekly on specific service days, or multi-day service durations), rather than disappearing if the calendar date shifts.

---

## 1. Overview & Core Concept

- **Problem**: When assigning a client work order to a staff member in the Daily Roster, the Weekly Roster cells currently fail to render the client details because:
  1. The lookup algorithm required an exact single-date string match (`serviceDate === dateStr`), ignoring multi-day durations and weekly/daily recurrence schedules.
  2. Service bookings with `recurrence: 'Weekly'`, `recurrence: 'Daily'`, or specified `weeklyDay` were not evaluated against the days of the week in the weekly view.
  3. The matching logic did not fall back to checking active daily assignments.
- **Solution**:
  - Update `getAssignmentForSlot` in `RosterContext` to match:
    - **Direct date match**: Work order scheduled for that specific calendar date.
    - **Daily recurrence**: Bookings set to `Daily` recurrence mapped to the employee appear across active work days.
    - **Weekly recurrence**: Bookings set to `Weekly` matching the column's day of the week (e.g., Sunday, Friday).
    - **Multi-day active spans**: Bookings active across `numberOfDays` duration starting from the booking start date.
  - Render the client assignment card with client name, location, timing, and agreed service charge in bright yellow cards, matching the reference spreadsheet layout.

---

## 2. User Experience & Visual Design

### Key User Flows
1. **Daily Roster Assignment**: The operations manager opens Daily Roster, selects a staff member (e.g., Ramesh Kumar) from the dropdown for a client order (e.g., Al-Thani Group Holding, shift Forenoon).
2. **Instant Sync Confirmation**: A subtle green confirmation toast confirms assignment to that staff member.
3. **Weekly Roster View**: The manager switches to Weekly Roster. In Ramesh Kumar's row for FN (Forenoon), Friday Oct 30 and any recurring matching days immediately display the highlighted yellow client card:
   - **Client Name**: Al-Thani Group Holding
   - **Location & Shift Time**: (West Bay Commercial Tower) 08:00 - 14:00
   - **Service & Rate**: Deep Commercial Cleaning (QAR 1,200)
   - **Hours Column**: Automatically populates scheduled hours (6 hrs) and rolls into the employee's total weekly hours.
4. **Unassigned Slots**: Continue to display the status dropdowns (`Available` in bright red, `ABSENT` in bright cyan, `Meeting` in amber, `OFF` in green) for any unbooked shifts.

---

## 3. Key Product Decisions & Trade-Offs

- **Multi-Factor Roster Matching**:
  - *Chosen Approach*: `getAssignmentForSlot` checks both direct calendar date assignments AND recurring rules (`recurrence === 'Daily'` or `dayName === booking.weeklyDay`).
  - *Why*: In commercial cleaning facility management, contracts are often recurring (e.g., every Sunday and Wednesday, or daily). An assignment made in the operational roster must show on all contractual service days of that week.
  - *Alternative Considered*: Single-day one-off copying only. Rejected because recurring client contracts would otherwise require manual daily re-entry for every individual day.

---

## 4. Technical Architecture & Data Strategy

```
┌────────────────────────────────────────────────────────┐
│                   RosterContext                        │
│  - bookings (with recurrence, weeklyDay, shift, staff)  │
│  - employees                                           │
│  - slotStatuses (Available, ABSENT, Meeting, OFF)      │
└──────────────────────────┬─────────────────────────────┘
                           │
             ┌─────────────┴─────────────┐
             ▼                           ▼
┌─────────────────────────┐ ┌─────────────────────────┐
│       Daily Roster      │ │      Weekly Roster      │
│  - Date picker          │ │  - Mon-Sun Matrix       │
│  - Work order table     │ │  - FN & AN rows per staff│
│  - assignEmployee(...)  │ │  - getAssignmentForSlot │
│  - Shift split selector │ │  - Yellow client card   │
└─────────────────────────┘ └─────────────────────────┘
```

### Matching Algorithm
```ts
function getAssignmentForSlot(employeeId, dateStr, dayName, shift) {
  // 1. Direct assignment match for this exact date and employee
  // 2. Or recurring Daily booking assigned to this employee
  // 3. Or recurring Weekly booking where booking.weeklyDay === dayName
  // 4. Ensure shift matches ('Forenoon' | 'Afternoon' | 'Full Day')
}
```
