import { describe, expect, it } from 'vitest'
import { importSample } from '../sample.ts'
import { initialState, logFor, ordersReducer } from './orders.ts'
import type { Action, AppState } from './orders.ts'
import type { WorkOrder } from './workOrder.ts'

const AT = '2026-12-09T15:00:00.000Z'

const start = () => initialState(importSample())

const find = (state: AppState, id: string) => {
  const found = state.orders.find((o) => o.id === id)
  if (!found) throw new Error(`${id} missing`)
  return found
}

const run = (state: AppState, ...actions: Action[]) => actions.reduce(ordersReducer, state)

describe('ordersReducer: edit', () => {
  it('writes one entry per changed field', () => {
    const state = start()
    const next = ordersReducer(state, {
      type: 'edit',
      id: 'WO-1005',
      changes: { priority: 'High', due: '2026-11-15', town: 'Hutchinson' },
      at: AT,
    })
    expect(next.audit).toEqual([
      { orderId: 'WO-1005', field: 'priority', oldValue: '', newValue: 'High', at: AT },
      { orderId: 'WO-1005', field: 'due', oldValue: '2026-11-09', newValue: '2026-11-15', at: AT },
    ])
    expect(find(next, 'WO-1005')).toMatchObject({ priority: 'High', due: '2026-11-15' })
  })

  it('writes nothing for a save that changes nothing', () => {
    const state = start()
    const o = find(state, 'WO-1003')
    const next = ordersReducer(state, {
      type: 'edit',
      id: o.id,
      changes: { customer: o.customer, priority: o.priority, due: o.due },
      at: AT,
    })
    expect(next).toBe(state)
    expect(next.audit).toEqual([])
  })

  it('ignores a status slipped into an edit', () => {
    const state = start()
    const changes = { status: 'Completed', issue: 'New issue' } as unknown as Partial<WorkOrder>
    const next = ordersReducer(state, { type: 'edit', id: 'WO-1002', changes, at: AT })
    expect(find(next, 'WO-1002').status).toBe('New')
    expect(next.audit.map((e) => e.field)).toEqual(['issue'])
  })

  it('refuses removing the technician from WO-1004 (Completed)', () => {
    const state = start()
    const next = ordersReducer(state, {
      type: 'edit',
      id: 'WO-1004',
      changes: { assignedTo: '', town: 'Hesston' },
      at: AT,
    })
    expect(next).toBe(state)
    expect(find(next, 'WO-1004').assignedTo).toBe('D. Ortiz')
  })

  it('still allows swapping the technician on WO-1004', () => {
    const next = ordersReducer(start(), {
      type: 'edit',
      id: 'WO-1004',
      changes: { assignedTo: 'T. Nguyen' },
      at: AT,
    })
    expect(find(next, 'WO-1004').assignedTo).toBe('T. Nguyen')
    expect(next.audit).toHaveLength(1)
  })

  it('ignores an unknown id', () => {
    const state = start()
    expect(ordersReducer(state, { type: 'edit', id: 'WO-9999', changes: { town: 'X' }, at: AT })).toBe(
      state,
    )
  })
})

describe('ordersReducer: move', () => {
  it('writes one status entry for WO-1003 Scheduled to In Progress', () => {
    const next = ordersReducer(start(), {
      type: 'move',
      id: 'WO-1003',
      status: 'In Progress',
      at: AT,
    })
    expect(find(next, 'WO-1003').status).toBe('In Progress')
    expect(next.audit).toEqual([
      { orderId: 'WO-1003', field: 'status', oldValue: 'Scheduled', newValue: 'In Progress', at: AT },
    ])
  })

  it('writes nothing for a refused move', () => {
    const state = start()
    expect(ordersReducer(state, { type: 'move', id: 'WO-1002', status: 'Completed', at: AT })).toBe(
      state,
    )
    expect(ordersReducer(state, { type: 'move', id: 'WO-1009', status: 'New', at: AT })).toBe(state)
    expect(state.audit).toEqual([])
  })

  it('takes WO-1002 through to Completed once a technician is set', () => {
    const move = (status: WorkOrder['status']): Action => ({ type: 'move', id: 'WO-1002', status, at: AT })
    let state = run(start(), move('Scheduled'), move('In Progress'))
    expect(find(state, 'WO-1002').status).toBe('In Progress')

    const refused = ordersReducer(state, move('Completed'))
    expect(refused).toBe(state)

    state = run(
      state,
      { type: 'edit', id: 'WO-1002', changes: { assignedTo: 'D. Ortiz' }, at: AT },
      move('Completed'),
    )
    expect(find(state, 'WO-1002').status).toBe('Completed')
    expect(state.audit.map((e) => `${e.field}:${e.oldValue}>${e.newValue}`)).toEqual([
      'status:New>Scheduled',
      'status:Scheduled>In Progress',
      'assignedTo:>D. Ortiz',
      'status:In Progress>Completed',
    ])
  })
})

describe('ordersReducer: create and load', () => {
  const newOrder: WorkOrder = {
    id: 'WO-1011',
    customer: 'New Customer',
    town: 'Newton',
    issue: 'New install',
    priority: 'Low',
    status: 'Completed',
    assignedTo: '',
    created: '2026-12-09',
    due: '2026-12-12',
  }

  it('writes one created entry and starts the order as New', () => {
    const next = ordersReducer(start(), { type: 'create', order: newOrder, at: AT })
    expect(find(next, 'WO-1011').status).toBe('New')
    expect(next.audit).toEqual([
      { orderId: 'WO-1011', field: 'order', oldValue: '', newValue: 'created', at: AT },
    ])
  })

  it('refuses a duplicate id', () => {
    const state = start()
    expect(ordersReducer(state, { type: 'create', order: { ...newOrder, id: 'WO-1001' }, at: AT })).toBe(
      state,
    )
  })

  it('clears the log on load', () => {
    const edited = ordersReducer(start(), { type: 'move', id: 'WO-1003', status: 'Cancelled', at: AT })
    expect(edited.audit).toHaveLength(1)
    const reset = ordersReducer(edited, { type: 'load', data: importSample() })
    expect(reset.audit).toEqual([])
    expect(find(reset, 'WO-1003').status).toBe('Scheduled')
  })
})

describe('logFor', () => {
  it("returns one order's entries newest first", () => {
    const state = run(
      start(),
      { type: 'move', id: 'WO-1003', status: 'In Progress', at: '2026-12-09T15:00:00.000Z' },
      { type: 'move', id: 'WO-1002', status: 'Scheduled', at: '2026-12-09T15:01:00.000Z' },
      { type: 'edit', id: 'WO-1003', changes: { town: 'Hesston' }, at: '2026-12-09T15:02:00.000Z' },
    )
    expect(logFor(state.audit, 'WO-1003').map((e) => e.field)).toEqual(['town', 'status'])
  })
})
