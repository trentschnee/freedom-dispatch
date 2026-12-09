import type { WorkOrder } from './workOrder.ts'

export const MISSING_PRIORITY = '(missing)'

// An empty string means "All" for status, town and priority.
export type ListQuery = {
  search: string
  status: string
  town: string
  priority: string
  sort: 'asc' | 'desc'
}

export const emptyQuery: ListQuery = {
  search: '',
  status: '',
  town: '',
  priority: '',
  sort: 'asc',
}

// The list on screen and the CSV export both come from this, so they can't
// drift apart. sort is stable, so orders due the same day keep stored order.
export function applyListQuery(orders: WorkOrder[], query: ListQuery): WorkOrder[] {
  const q = query.search.trim().toLowerCase()
  return orders
    .filter((o) => {
      if (query.status && o.status !== query.status) return false
      if (query.town && o.town !== query.town) return false
      if (
        query.priority === MISSING_PRIORITY
          ? o.priority !== ''
          : query.priority && o.priority !== query.priority
      ) {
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
      return query.sort === 'asc' ? cmp : -cmp
    })
}
