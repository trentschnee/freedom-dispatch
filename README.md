# Freedom Dispatch: work order tracker

Live: https://freedom-dispatch.vercel.app

Run it: `npm install`, then `npm run dev`. Tests: `npm test` (135 tests).

## Assumptions
- Status moves one step forward at a time: New, Scheduled, In Progress, Completed. No skipping, no going back. Cancelled is allowed from any status and is final.
- Completed needs a technician. Imported rows that already break this (WO-1008) are loaded and flagged, not changed.
- Past due means the due date is before today's local date and the status is not Completed or Cancelled.
- Average days open uses the date the order was marked Completed in the app. Imported Completed orders have no such date, so they fall back to the due date, and the summary says how many did.
- Data is stored in the browser (localStorage). No server and no logins.
- The brief does not say whether project setup counts toward the 75 minutes, so I counted it. The specs in `specs/` were written before the timer started.

## Messy rows
| Row | Problem | What the app does |
|---|---|---|
| WO-1002 (second copy) | Duplicate id | Keeps the first, rejects the second |
| WO-1002, WO-1006 | Wrong letter case in priority or status | Matches to the allowed value |
| WO-1005 | Priority empty | Loads with no priority and flags it. Never guesses |
| WO-1006 | Due date 11/08/2026 | Reads as MM/DD/YYYY, stores 2026-11-08 |
| WO-1008 | Completed with no technician | Loads unchanged and flags it |
| WO-1010 | Due before created | Loads unchanged and flags it |

Result: 10 read, 9 loaded, 1 rejected, 4 field fixes, 3 flagged. Every fix, flag and rejection shows in the import report on screen with the raw value. Not in the sample but handled: an unknown status or priority, an unreadable or empty date, or a missing id rejects the row with the reason.

## What works and what does not
- Works: list, import report, create and edit form with validation, status flow, audit log per order, search, filters, sort, past-due flag, summary, CSV export of the filtered list.
- Not built: the two optional items (dispatcher and technician views, importing a new CSV).
- Limits: the audit log records what and when, not who, because there is no login. Data lives in one browser. Screen behavior (confirm on reset, file download) was checked by hand, not by tests.

## How I used Claude
- Before coding, I worked through the decisions with Claude in chat (what to do with each messy row, the status rules) and had it draft one short spec per feature with acceptance checks. I reviewed them before any code.
- In Claude Code, `CLAUDE.md` holds my rules and `.claude/settings.json` denies `git push`. For each step I asked for a plan only, read it, then asked for the build with full build and test output. Claude committed. I read the diff and pushed.
- Decisions I made where the specs had gaps: trimming spaces is silent cleanup, not a reported fix. An empty date rejects the row. The rule that a technician cannot be removed from a Completed order is enforced in the reducer as well as the form, so no path can bypass it.
- Changed: Claude left search, filter and sort untested inside a component. I had it moved to a pure function with tests and reused for the export, so the file always matches the list.
- Checked: I cleared the session and asked for a review of the code against every acceptance list. No failures. It found two risks outside the specs (a selected filter choice could vanish from its dropdown, and the export link was freed too early). I had both fixed.

## Before real customer data
- A server with access checks on every request, and logins so the audit log records who.
- A real database (Postgres) that enforces unique ids and the status rule, not only the browser.
- Guard exported CSV against spreadsheet formula injection (cells starting with `=`, `+`, `-`, `@`).
- Backups, and a review with the team of how ambiguous dates such as 03/04/2026 should be read.