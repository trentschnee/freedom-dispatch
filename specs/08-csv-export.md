# Spec 08: CSV export

## Behavior
1. An Export button downloads the list exactly as shown: current search, filters and sort.
2. Same columns and order as the input file: id, customer, town, issue, priority, status, assigned_to, created, due.
3. File name includes the date, for example `work-orders-2026-12-08.csv`.

## Data
- Fields are quoted and escaped by the CSV library, so commas and quotes in a customer name do not break the file.
- Dates export as `YYYY-MM-DD`.

## Acceptance
- With status = Scheduled, the file has a header and 3 rows.
- With no filters, the file has 9 rows and can be read back by the parser with the same values.
- A test checks a field containing a comma and a quote.

## Out of scope
- Excel format, exporting the audit log.
- Guarding against spreadsheet formulas in exported text. Listed in the README under "before real customer data".