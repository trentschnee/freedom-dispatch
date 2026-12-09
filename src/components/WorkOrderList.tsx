import { useState } from 'react'
import { PRIORITIES, STATUSES, type WorkOrder } from '../domain/workOrder.ts'
import { WorkOrderTable } from './WorkOrderTable.tsx'

const MISSING = '(missing)'

type Props = {
  orders: WorkOrder[]
  today: string
  onSelect: (id: string) => void
}

export function WorkOrderList({ orders, today, onSelect }: Props) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [town, setTown] = useState('')
  const [priority, setPriority] = useState('')
  const [sort, setSort] = useState<'asc' | 'desc'>('asc')

  // built from the data each render so a new town shows up on its own
  const statuses = STATUSES.filter((s) => orders.some((o) => o.status === s))
  const towns = [...new Set(orders.map((o) => o.town))].sort()
  const priorities = PRIORITIES.filter((p) => orders.some((o) => o.priority === p))

  const q = query.trim().toLowerCase()
  const shown = orders
    .filter((o) => {
      if (status && o.status !== status) return false
      if (town && o.town !== town) return false
      if (priority === MISSING ? o.priority !== '' : priority && o.priority !== priority) {
        return false
      }
      if (!q) return true
      return [o.id, o.customer, o.town, o.issue, o.assignedTo].some((f) =>
        f.toLowerCase().includes(q),
      )
    })
    .sort((a, b) => {
      // due is YYYY-MM-DD so text order is date order
      const cmp = a.due < b.due ? -1 : a.due > b.due ? 1 : 0
      return sort === 'asc' ? cmp : -cmp
    })

  return (
    <section>
      <p>
        <label>
          Search <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>{' '}
        <label>
          Status{' '}
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All</option>
            {statuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>{' '}
        <label>
          Town{' '}
          <select value={town} onChange={(e) => setTown(e.target.value)}>
            <option value="">All</option>
            {towns.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>{' '}
        <label>
          Priority{' '}
          <select value={priority} onChange={(e) => setPriority(e.target.value)}>
            <option value="">All</option>
            {priorities.map((p) => (
              <option key={p}>{p}</option>
            ))}
            <option>{MISSING}</option>
          </select>
        </label>{' '}
        <label>
          Due{' '}
          <select value={sort} onChange={(e) => setSort(e.target.value as 'asc' | 'desc')}>
            <option value="asc">Earliest first</option>
            <option value="desc">Latest first</option>
          </select>
        </label>
      </p>
      <p>
        Showing {shown.length} of {orders.length} orders
      </p>
      <WorkOrderTable orders={shown} today={today} onSelect={onSelect} />
    </section>
  )
}
