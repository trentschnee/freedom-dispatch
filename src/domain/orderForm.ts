import { isValidIsoDate } from './dates.ts'
import type { EditableField } from './orders.ts'
import { KEEP_TECHNICIAN, removesTechnician } from './statusFlow.ts'
import { PRIORITIES } from './workOrder.ts'
import type { Priority, WorkOrder } from './workOrder.ts'

// Raw text from the inputs. Status, id and created are not here on purpose.
export type FormValues = {
  customer: string
  town: string
  issue: string
  priority: string
  assignedTo: string
  due: string
}

export type FormErrors = Partial<Record<keyof FormValues, string>>

export type FormResult =
  | { ok: true; changes: Pick<WorkOrder, EditableField> }
  | { ok: false; errors: FormErrors }

export function blankValues(): FormValues {
  return { customer: '', town: '', issue: '', priority: '', assignedTo: '', due: '' }
}

export function valuesFrom(order: WorkOrder): FormValues {
  return {
    customer: order.customer,
    town: order.town,
    issue: order.issue,
    priority: order.priority,
    assignedTo: order.assignedTo,
    due: order.due,
  }
}

const ID_NUMBER = /^WO-(\d+)$/

// Highest WO number plus one. Gaps are left alone.
export function nextId(orders: WorkOrder[]): string {
  let max = 1000
  for (const o of orders) {
    const m = ID_NUMBER.exec(o.id)
    if (m) max = Math.max(max, Number(m[1]))
  }
  return `WO-${max + 1}`
}

export function technicians(orders: WorkOrder[]): string[] {
  const names = new Set(orders.map((o) => o.assignedTo.trim()).filter((n) => n !== ''))
  return [...names].sort()
}

function isPriority(value: string): value is Priority {
  return (PRIORITIES as readonly string[]).includes(value)
}

// created is the order's created date (today for a new one). original is the
// order being edited, left out when creating.
export function validateOrderForm(
  values: FormValues,
  ctx: { created: string; original?: WorkOrder },
): FormResult {
  const errors: FormErrors = {}
  const customer = values.customer.trim()
  const town = values.town.trim()
  const issue = values.issue.trim()
  const assignedTo = values.assignedTo.trim()
  const due = values.due.trim()
  const priority = values.priority

  if (customer === '') errors.customer = 'Required'
  if (town === '') errors.town = 'Required'
  if (issue === '') errors.issue = 'Required'
  if (!isPriority(priority)) errors.priority = 'Choose a priority'

  if (due === '') errors.due = 'Required'
  else if (!isValidIsoDate(due)) errors.due = 'Not a real date'
  else if (due < ctx.created) errors.due = `Due cannot be before created (${ctx.created})`

  if (ctx.original && removesTechnician(ctx.original, assignedTo)) {
    errors.assignedTo = KEEP_TECHNICIAN
  }

  if (Object.keys(errors).length > 0 || !isPriority(priority)) return { ok: false, errors }
  return { ok: true, changes: { customer, town, issue, priority, assignedTo, due } }
}
