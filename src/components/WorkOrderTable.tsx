import { flagsFor, isPastDue } from '../domain/flags.ts'
import type { WorkOrder } from '../domain/workOrder.ts'

type Props = {
  orders: WorkOrder[]
  today: string
  onSelect: (id: string) => void
}

export function WorkOrderTable({ orders, today, onSelect }: Props) {
  return (
    <table>
      <thead>
        <tr>
          <th>ID</th>
          <th>Customer</th>
          <th>Town</th>
          <th>Issue</th>
          <th>Priority</th>
          <th>Status</th>
          <th>Technician</th>
          <th>Created</th>
          <th>Due</th>
          <th>Flags</th>
        </tr>
      </thead>
      <tbody>
        {orders.map((o) => {
          const messages = flagsFor(o).map((f) => f.message)
          if (isPastDue(o, today)) messages.push('past due')
          return (
            <tr key={o.id} className={messages.length > 0 ? 'flagged' : undefined}>
              <td>
                <button type="button" onClick={() => onSelect(o.id)}>
                  {o.id}
                </button>
              </td>
              <td>{o.customer}</td>
              <td>{o.town}</td>
              <td>{o.issue}</td>
              <td>{o.priority}</td>
              <td>{o.status}</td>
              <td>{o.assignedTo}</td>
              <td>{o.created}</td>
              <td>{o.due}</td>
              <td>{messages.join(', ')}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
