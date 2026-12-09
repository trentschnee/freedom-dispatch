import { daysBetween, localDateOf } from './dates.ts'
import { isPastDue } from './flags.ts'
import type { AuditEntry } from './orders.ts'
import { STATUSES } from './workOrder.ts'
import type { Status, WorkOrder } from './workOrder.ts'

export type Summary = {
  byStatus: Record<Status, number>
  pastDue: number
  completed: number
  // Completed orders with no audit entry for completing, so due was used
  fallback: number
  // null when nothing is Completed; the screen shows a dash
  averageDaysOpen: number | null
}

// Completion date is the local day of the latest move to Completed. Imported
// orders never had that move, so their due date stands in.
function completionDate(order: WorkOrder, audit: AuditEntry[]): string | null {
  for (let i = audit.length - 1; i >= 0; i--) {
    const e = audit[i]
    if (e.orderId === order.id && e.field === 'status' && e.newValue === 'Completed') {
      return localDateOf(e.at)
    }
  }
  return null
}

// Covers every order, not the filtered list
export function summarize(orders: WorkOrder[], audit: AuditEntry[], today: string): Summary {
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<Status, number>
  let pastDue = 0
  let completed = 0
  let fallback = 0
  let totalDays = 0

  for (const o of orders) {
    byStatus[o.status] += 1
    if (isPastDue(o, today)) pastDue += 1
    if (o.status !== 'Completed') continue
    completed += 1
    let done = completionDate(o, audit)
    if (done === null) {
      done = o.due
      fallback += 1
    }
    totalDays += daysBetween(o.created, done)
  }

  return {
    byStatus,
    pastDue,
    completed,
    fallback,
    averageDaysOpen: completed === 0 ? null : totalDays / completed,
  }
}
