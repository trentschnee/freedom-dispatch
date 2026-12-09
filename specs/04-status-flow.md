# Spec 04: Status flow

## Behavior
1. Forward moves, one step at a time: New > Scheduled > In Progress > Completed.
2. No skipping and no going back.
3. Cancelled is allowed from any other status. Cancelled is final.
4. A move to Completed is refused unless a technician is assigned.
5. The screen offers only the moves that are allowed, and shows the reason when one is refused ("Assign a technician first").
6. Imported orders keep the status they came with, even if they break rule 4 (WO-1008). The rule applies to moves made in the app.

## Data
- One pure function decides every move: `canTransition(order, nextStatus)` returns ok, or a reason.
- The reducer calls it before any status change. The form and the buttons cannot bypass it.

## Acceptance
- A test table covers every pair of statuses, allowed and refused.
- WO-1002 (New, no technician) can go to Scheduled and In Progress, and is refused at Completed until a technician is set.
- WO-1009 (Cancelled) offers no moves.
- WO-1004 (Completed) offers only Cancelled.

## Out of scope
- Reopening a Completed or Cancelled order.
- Requiring a technician for Scheduled or In Progress. The brief does not ask for it.