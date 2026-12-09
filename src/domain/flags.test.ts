import { describe, expect, it } from 'vitest'
import { flagsFor } from './flags.ts'
import type { WorkOrder } from './workOrder.ts'

const clean: WorkOrder = {
  id: 'WO-1',
  customer: 'Test',
  town: 'Newton',
  issue: 'Thing broke',
  priority: 'High',
  status: 'Completed',
  assignedTo: 'T. Nguyen',
  created: '2026-11-01',
  due: '2026-11-03',
}

const messages = (o: WorkOrder) => flagsFor(o).map((f) => f.message)

describe('flagsFor', () => {
  it('has no flags for a clean order', () => {
    expect(flagsFor(clean)).toEqual([])
  })

  it('flags a missing priority until one is set', () => {
    const order = { ...clean, priority: '' as const }
    expect(messages(order)).toEqual(['priority missing'])
    expect(messages({ ...order, priority: 'Low' })).toEqual([])
  })

  it('flags completed without technician until one is assigned', () => {
    const order = { ...clean, assignedTo: '' }
    expect(messages(order)).toEqual(['completed without technician'])
    expect(messages({ ...order, assignedTo: 'D. Ortiz' })).toEqual([])
  })

  it('does not flag an unassigned order that is not completed', () => {
    expect(flagsFor({ ...clean, status: 'New', assignedTo: '' })).toEqual([])
  })

  it('flags due before created until the dates are fixed', () => {
    const order = { ...clean, created: '2026-11-12', due: '2026-11-05' }
    expect(messages(order)).toEqual(['due before created'])
    expect(messages({ ...order, due: '2026-11-15' })).toEqual([])
  })

  it('does not flag due on the same day as created', () => {
    expect(flagsFor({ ...clean, due: clean.created })).toEqual([])
  })
})
