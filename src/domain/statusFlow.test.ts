import { describe, expect, it } from 'vitest'
import { importSample } from '../sample.ts'
import { canTransition, removesTechnician, statusMoves } from './statusFlow.ts'
import type { Status, WorkOrder } from './workOrder.ts'

const order: WorkOrder = {
  id: 'WO-1',
  customer: 'Test',
  town: 'Newton',
  issue: 'Thing broke',
  priority: 'High',
  status: 'New',
  assignedTo: 'T. Nguyen',
  created: '2026-11-01',
  due: '2026-11-03',
}

const OK = 'ok'

// every from/to pair, with a technician assigned
const pairs: [Status, Status, string][] = [
  ['New', 'New', 'Already New'],
  ['New', 'Scheduled', OK],
  ['New', 'In Progress', 'Cannot skip a step'],
  ['New', 'Completed', 'Cannot skip a step'],
  ['New', 'Cancelled', OK],

  ['Scheduled', 'New', 'Cannot go back'],
  ['Scheduled', 'Scheduled', 'Already Scheduled'],
  ['Scheduled', 'In Progress', OK],
  ['Scheduled', 'Completed', 'Cannot skip a step'],
  ['Scheduled', 'Cancelled', OK],

  ['In Progress', 'New', 'Cannot go back'],
  ['In Progress', 'Scheduled', 'Cannot go back'],
  ['In Progress', 'In Progress', 'Already In Progress'],
  ['In Progress', 'Completed', OK],
  ['In Progress', 'Cancelled', OK],

  ['Completed', 'New', 'Cannot go back'],
  ['Completed', 'Scheduled', 'Cannot go back'],
  ['Completed', 'In Progress', 'Cannot go back'],
  ['Completed', 'Completed', 'Already Completed'],
  ['Completed', 'Cancelled', OK],

  ['Cancelled', 'New', 'Cancelled is final'],
  ['Cancelled', 'Scheduled', 'Cancelled is final'],
  ['Cancelled', 'In Progress', 'Cancelled is final'],
  ['Cancelled', 'Completed', 'Cancelled is final'],
  ['Cancelled', 'Cancelled', 'Already Cancelled'],
]

const verdict = (o: WorkOrder, next: Status) => {
  const result = canTransition(o, next)
  return result.ok ? OK : result.reason
}

const sampleOrder = (id: string) => {
  const found = importSample().orders.find((o) => o.id === id)
  if (!found) throw new Error(`${id} not in sample`)
  return found
}

const offered = (o: WorkOrder) =>
  statusMoves(o)
    .filter((m) => m.result.ok)
    .map((m) => m.status)

describe('canTransition', () => {
  it('covers all 25 pairs', () => {
    expect(pairs).toHaveLength(25)
  })

  it.each(pairs)('%s -> %s: %s', (from, to, expected) => {
    expect(verdict({ ...order, status: from }, to)).toBe(expected)
  })

  it('refuses Completed without a technician', () => {
    const o = { ...order, status: 'In Progress' as const, assignedTo: '' }
    expect(verdict(o, 'Completed')).toBe('Assign a technician first')
    expect(verdict({ ...o, assignedTo: '   ' }, 'Completed')).toBe('Assign a technician first')
    expect(verdict({ ...o, assignedTo: 'D. Ortiz' }, 'Completed')).toBe(OK)
  })

  it('does not need a technician for Scheduled or In Progress', () => {
    const o = { ...order, assignedTo: '' }
    expect(verdict(o, 'Scheduled')).toBe(OK)
    expect(verdict({ ...o, status: 'Scheduled' }, 'In Progress')).toBe(OK)
  })
})

describe('statusMoves', () => {
  it('offers the next step and Cancel for a new order', () => {
    expect(offered(sampleOrder('WO-1002'))).toEqual(['Scheduled', 'Cancelled'])
  })

  it('shows the reason when Completed is refused', () => {
    const o = { ...sampleOrder('WO-1002'), status: 'In Progress' as const }
    expect(statusMoves(o)).toEqual([
      { status: 'Completed', result: { ok: false, reason: 'Assign a technician first' } },
      { status: 'Cancelled', result: { ok: true } },
    ])
  })

  it('offers no moves for WO-1009 (Cancelled)', () => {
    expect(statusMoves(sampleOrder('WO-1009'))).toEqual([])
  })

  it('offers only Cancelled for WO-1004 (Completed)', () => {
    expect(offered(sampleOrder('WO-1004'))).toEqual(['Cancelled'])
  })

  it('leaves imported WO-1008 Completed without a technician, and it can be cancelled', () => {
    const o = sampleOrder('WO-1008')
    expect(o.status).toBe('Completed')
    expect(o.assignedTo).toBe('')
    expect(offered(o)).toEqual(['Cancelled'])
  })
})

describe('removesTechnician', () => {
  it('is true when clearing the technician on WO-1004 (Completed)', () => {
    const o = sampleOrder('WO-1004')
    expect(removesTechnician(o, '')).toBe(true)
    expect(removesTechnician(o, '   ')).toBe(true)
  })

  it('allows swapping the technician on a Completed order', () => {
    expect(removesTechnician(sampleOrder('WO-1004'), 'T. Nguyen')).toBe(false)
  })

  it('is false when there was nothing to remove (WO-1008)', () => {
    expect(removesTechnician(sampleOrder('WO-1008'), '')).toBe(false)
  })

  it('is false for an order that is not Completed', () => {
    expect(removesTechnician(sampleOrder('WO-1003'), '')).toBe(false)
  })
})
