# Spec 05: Search, filter, sort, past-due flag

## Behavior
1. Search box matches id, customer, town, issue and technician, ignoring case.
2. Filters: status, town, priority. Each has an "All" choice. Priority also has "(missing)".
3. Filter choices come from the data, so a new town appears on its own.
4. Sort by due date, ascending or descending.
5. Search, filters and sort combine.
6. An order is past due when its due date is before today's local date and its status is not Completed or Cancelled. Past-due rows carry a visible flag.
7. The list shows how many orders match out of the total.

## Data
- One pure function: `isPastDue(order, today)`, where today is `YYYY-MM-DD` in local time.
- Dates are compared as text.

## Acceptance
- Status = Scheduled shows WO-1003, WO-1005, WO-1010.
- Searching "ortiz" shows WO-1004, WO-1005, WO-1010.
- Priority = (missing) shows WO-1005.
- WO-1004, WO-1008 and WO-1009 are never flagged past due.
- Tests cover isPastDue for: due yesterday, due today, Completed, Cancelled.

## Out of scope
- Saved filters, multi-select filters, sorting by other columns.