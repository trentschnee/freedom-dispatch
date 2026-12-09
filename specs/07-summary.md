# Spec 07: Summary

## Behavior
1. Count by status, for all five statuses, including zeros.
2. Count past due, using the rule in spec 05.
3. Average days open for Completed orders, to one decimal.
4. The summary covers all work orders, not only the filtered list.

## Data
- Days open = completion date minus created date.
- Completion date = the latest audit entry that changed status to Completed, where one exists. Otherwise the due date. This matches my Part 3c answer.
- The summary says how many orders used the fallback.
- With no Completed orders, show a dash, not NaN or 0.

## Acceptance
- Sample data: New 1, Scheduled 3, In Progress 2, Completed 2, Cancelled 1.
- Sample data: average days open is 2.0, from 2 orders, both on the due-date fallback.
- Completing an order in the app changes the average using its audit entry time.
- Tests cover: no Completed orders, fallback only, and a mix.

## Out of scope
- Charts, per-technician workload, date ranges.