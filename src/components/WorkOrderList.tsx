import { useState } from 'react'
import { toCsv } from '../domain/csv.ts'
import { applyListQuery, emptyQuery, MISSING_PRIORITY } from '../domain/listQuery.ts'
import type { ListQuery } from '../domain/listQuery.ts'
import { PRIORITIES, STATUSES, type WorkOrder } from '../domain/workOrder.ts'
import { WorkOrderTable } from './WorkOrderTable.tsx'

type Props = {
  orders: WorkOrder[]
  today: string
  onSelect: (id: string) => void
}

export function WorkOrderList({ orders, today, onSelect }: Props) {
  const [query, setQuery] = useState<ListQuery>(emptyQuery)
  const set = (changes: Partial<ListQuery>) => setQuery((q) => ({ ...q, ...changes }))

  // Status and priority always list every allowed value, so a selected choice
  // can't vanish when the last matching order moves. Towns come from the data
  // so a new town shows up on its own.
  const towns = [...new Set(orders.map((o) => o.town))].sort()

  const shown = applyListQuery(orders, query)

  // exports the same array the table renders, so the file matches the screen
  function handleExport() {
    const blob = new Blob([toCsv(shown)], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `work-orders-${today}.csv`
    a.click()
    // revoking right away can cancel the download in some browsers, so give
    // the click time to start it first
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <section>
      <p>
        <label>
          Search{' '}
          <input
            type="search"
            value={query.search}
            onChange={(e) => set({ search: e.target.value })}
          />
        </label>{' '}
        <label>
          Status{' '}
          <select value={query.status} onChange={(e) => set({ status: e.target.value })}>
            <option value="">All</option>
            {STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>{' '}
        <label>
          Town{' '}
          <select value={query.town} onChange={(e) => set({ town: e.target.value })}>
            <option value="">All</option>
            {towns.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>{' '}
        <label>
          Priority{' '}
          <select value={query.priority} onChange={(e) => set({ priority: e.target.value })}>
            <option value="">All</option>
            {PRIORITIES.map((p) => (
              <option key={p}>{p}</option>
            ))}
            <option>{MISSING_PRIORITY}</option>
          </select>
        </label>{' '}
        <label>
          Due{' '}
          <select
            value={query.sort}
            onChange={(e) => set({ sort: e.target.value as ListQuery['sort'] })}
          >
            <option value="asc">Earliest first</option>
            <option value="desc">Latest first</option>
          </select>
        </label>
      </p>
      <p>
        Showing {shown.length} of {orders.length} orders{' '}
        <button type="button" onClick={handleExport}>
          Export
        </button>
      </p>
      <WorkOrderTable orders={shown} today={today} onSelect={onSelect} />
    </section>
  )
}
