# Spec 02: Bad rows

## Behavior
The sample data is not clean. Nothing is fixed, flagged or dropped silently. Every decision shows in an import report on screen.

| Case | Sample row | Decision | Report as |
|---|---|---|---|
| Same id appears twice | WO-1002 (second copy) | Keep the first, reject the second | Rejected: duplicate id |
| Wrong letter case in priority or status | WO-1002 "medium", "new"; WO-1006 "In progress" | Match to the allowed value, ignoring case | Fixed |
| Priority empty | WO-1005 | Load with no priority. Never guess | Flagged: priority missing |
| Date not in YYYY-MM-DD | WO-1006 due 11/08/2026 | Read as MM/DD/YYYY and store as 2026-11-08 | Fixed: date converted |
| Completed with no technician | WO-1008 | Load unchanged | Flagged: completed without technician |
| Due before created | WO-1010 | Load unchanged | Flagged: due before created |
| Unknown status, unreadable date, or missing id | none in sample | Reject the row | Rejected, with the reason |

- Leading and trailing spaces are trimmed on every field.
- A gap in the id sequence (no WO-1007) is not an error.
- Flags stay visible on the row in the list until the data is corrected.

## Data
- Allowed priority: High, Medium, Low, or empty.
- Allowed status: New, Scheduled, In Progress, Completed, Cancelled.
- Import report: counts for read, loaded, rejected, fixed, flagged, plus one line per affected row with id, field, raw value, result.

## Acceptance
- Report for the sample: 10 read, 9 loaded, 1 rejected, 4 field fixes on 2 rows (WO-1002 priority case, WO-1002 status case, WO-1006 status case, WO-1006 date), 3 rows flagged (WO-1005, WO-1008, WO-1010).
- WO-1002 appears once, with priority Medium and status New.
- WO-1006 shows status In Progress and due 2026-11-08.
- A test covers each row in the table above.

## Out of scope
- Auto-assigning a technician or a priority.
- Merging duplicates that differ.