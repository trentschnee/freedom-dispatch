# Spec 03: Create and edit form

## Behavior
1. One form creates a new work order and edits an existing one.
2. Create: id is generated as the highest existing number plus one (next is WO-1011). Created is today. Status starts as New.
3. Edit: id and created are read-only.
4. Status is not a free field. It changes only through the moves allowed in spec 04.
5. Errors show next to the field. Nothing is saved until the form is valid.
6. Every saved change goes through the same reducer as status changes, so it is logged (spec 06).

## Data
Validation:
- customer, town, issue: required, trimmed, not blank.
- priority: High, Medium or Low. Required on create and on edit, so editing WO-1005 means choosing one, which clears its flag.
- due: required, a real date, not before created.
- technician: optional. Pick from technicians already in the data, or type a new name.
- A technician cannot be removed from a Completed order.

## Acceptance
- Saving a blank form shows the required errors and saves nothing.
- A due date before created is refused with a message.
- A new order appears in the list as WO-1011 with status New.
- Removing the technician from WO-1004 is refused with a message.
- Saving with no changes writes no audit entry.

## Out of scope
- Deleting work orders. Cancel is the way to close one.
- Editing id or created.