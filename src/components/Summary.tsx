import type { AuditEntry } from '../domain/orders.ts'
import { summarize } from '../domain/summary.ts'
import { STATUSES } from '../domain/workOrder.ts'
import type { WorkOrder } from '../domain/workOrder.ts'

type Props = {
  orders: WorkOrder[]
  audit: AuditEntry[]
  today: string
}

export function Summary({ orders, audit, today }: Props) {
  const s = summarize(orders, audit, today)
  const average = s.averageDaysOpen === null ? '—' : s.averageDaysOpen.toFixed(1)
  return (
    <section>
      <h2>Summary</h2>
      <p>
        {STATUSES.map((status) => `${status}: ${s.byStatus[status]}`).join(' · ')}
        {' · '}Past due: {s.pastDue}
      </p>
      <p>
        Average days open: {average} ({s.completed} completed, {s.fallback} using due date)
      </p>
    </section>
  )
}
