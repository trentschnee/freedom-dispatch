import type { ImportResult } from './importRows.ts'
import { canTransition, removesTechnician } from './statusFlow.ts'
import type { Status, WorkOrder } from './workOrder.ts'

// at is an ISO timestamp (new Date().toISOString()), not a YYYY-MM-DD date
export type AuditEntry = {
  orderId: string
  field: string
  oldValue: string
  newValue: string
  at: string
}

export type AppState = ImportResult & { audit: AuditEntry[] }

// status only changes through a move; id and created never change
export const EDITABLE_FIELDS = [
  'customer',
  'town',
  'issue',
  'priority',
  'assignedTo',
  'due',
] as const
export type EditableField = (typeof EDITABLE_FIELDS)[number]

export type Action =
  | { type: 'move'; id: string; status: Status; at: string }
  | { type: 'edit'; id: string; changes: Partial<Pick<WorkOrder, EditableField>>; at: string }
  | { type: 'create'; order: WorkOrder; at: string }
  | { type: 'load'; data: ImportResult }

export function initialState(data: ImportResult): AppState {
  return { ...data, audit: [] }
}

function replaceOrder(state: AppState, updated: WorkOrder, entries: AuditEntry[]): AppState {
  return {
    ...state,
    orders: state.orders.map((o) => (o.id === updated.id ? updated : o)),
    audit: [...state.audit, ...entries],
  }
}

// Every change to an order goes through here, so the status rule and the
// audit log can't be skipped. Anything refused returns the same state object.
export function ordersReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'move': {
      const order = state.orders.find((o) => o.id === action.id)
      if (!order || !canTransition(order, action.status).ok) return state
      return replaceOrder(state, { ...order, status: action.status }, [
        {
          orderId: order.id,
          field: 'status',
          oldValue: order.status,
          newValue: action.status,
          at: action.at,
        },
      ])
    }

    case 'edit': {
      const order = state.orders.find((o) => o.id === action.id)
      if (!order) return state
      const nextTech = action.changes.assignedTo
      if (nextTech !== undefined && removesTechnician(order, nextTech)) return state
      const updated: WorkOrder = { ...order }
      const entries: AuditEntry[] = []
      // only walk the editable fields, so a stray status in changes is ignored
      for (const field of EDITABLE_FIELDS) {
        const next = action.changes[field]
        if (next === undefined || next === order[field]) continue
        Object.assign(updated, { [field]: next })
        entries.push({
          orderId: order.id,
          field,
          oldValue: order[field],
          newValue: next,
          at: action.at,
        })
      }
      if (entries.length === 0) return state
      return replaceOrder(state, updated, entries)
    }

    case 'create': {
      if (state.orders.some((o) => o.id === action.order.id)) return state
      const order: WorkOrder = { ...action.order, status: 'New' }
      return {
        ...state,
        orders: [...state.orders, order],
        audit: [
          ...state.audit,
          { orderId: order.id, field: 'order', oldValue: '', newValue: 'created', at: action.at },
        ],
      }
    }

    case 'load':
      return initialState(action.data)
  }
}

// Entries are appended in order, so reversing gives newest first even when
// two share a timestamp.
export function logFor(audit: AuditEntry[], id: string): AuditEntry[] {
  return audit.filter((e) => e.orderId === id).reverse()
}
