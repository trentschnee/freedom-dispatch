# Spec 06: Audit log

## Behavior
1. Every edit and every status change writes an entry: work order id, field, old value, new value, time.
2. One entry per changed field. A save that changes nothing writes nothing.
3. Creating an order writes one "created" entry.
4. Entries are never edited or deleted in the app.
5. Each work order has a log view, newest first.

## Data
- Entries are written in the reducer, the only place orders change, so no path can skip the log.
- Time is stored as an ISO timestamp and shown in local time.
- There is no login, so there is no "who". That is stated in the README as the first thing to add.
- Fixes made during import are in the import report, not the audit log.

## Acceptance
- Changing priority and due in one save writes two entries with the right old and new values.
- Moving WO-1003 from Scheduled to In Progress writes one status entry.
- A refused move writes nothing.
- Entries survive a refresh. Reset clears them.
- A test checks the entries for an edit, a status change, and a no-change save.

## Out of scope
- Undo, exporting the log, recording who made the change.