# Spec 01: Load and list

## Behavior
1. On first run, load the bundled sample CSV, apply the rules in spec 02, and save the result in the browser.
2. On later runs, load from the browser, not the CSV.
3. Show every loaded work order in a table: id, customer, town, issue, priority, status, technician, created, due.
4. A "Reset to sample data" button reloads the CSV and clears saved changes, after a confirm.

## Data
- Source file: `src/data/work-orders.csv`, the rows from the brief, unchanged.
- Columns: id, customer, town, issue, priority, status, assigned_to, created, due.
- Storage: localStorage, one versioned key. No server.
- Dates are kept as `YYYY-MM-DD` text. Never build a `Date` from that text for comparing.
- CSV is read with a real parser (Papaparse), not `split(',')`.

## Acceptance
- A fresh browser shows 9 work orders (10 rows, 1 rejected by spec 02).
- A refresh keeps any edits made.
- Reset returns to the same 9.
- `npm run build` and `npm test` pass.

## Out of scope
- Uploading a new CSV (optional item in the brief).
- Paging. The list is small.