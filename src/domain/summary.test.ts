import { describe, expect, it } from 'vitest'
import sampleCsv from '../data/work-orders.csv?raw'
import { parseCsv } from './csv.ts'
import { importRows } from './importRows.ts'
import { initialState, ordersReducer } from './orders.ts'
import { summarize } from './summary.ts'

const sample = initialState(importRows(parseCsv(sampleCsv)))
const today = '2026-12-09'

// local time, so the test gives the same day in any time zone
const localAt = (y: number, m: number, d: number, h = 17) =>
  new Date(y, m - 1, d, h, 0).toISOString()

describe('summarize', () => {
  it('counts every status on the sample, zeros included', () => {
    const s = summarize(sample.orders, sample.audit, today)
    expect(s.byStatus).toEqual({
      New: 1,
      Scheduled: 3,
      'In Progress': 2,
      Completed: 2,
      Cancelled: 1,
    })
    expect(summarize([], [], today).byStatus).toEqual({
      New: 0,
      Scheduled: 0,
      'In Progress': 0,
      Completed: 0,
      Cancelled: 0,
    })
  })

  it('counts past due with the spec 05 rule', () => {
    // open orders WO-1001, 1002, 1003, 1005, 1006, 1010 are all due in November
    expect(summarize(sample.orders, sample.audit, today).pastDue).toBe(6)
    expect(summarize(sample.orders, sample.audit, '2026-11-01').pastDue).toBe(0)
  })

  it('falls back to due date when there is no completion entry (sample)', () => {
    const s = summarize(sample.orders, sample.audit, today)
    expect(s.completed).toBe(2)
    expect(s.fallback).toBe(2)
    expect(s.averageDaysOpen).toBe(2)
    expect(s.averageDaysOpen?.toFixed(1)).toBe('2.0')
  })

  it('has no average with no Completed orders', () => {
    const open = sample.orders.filter((o) => o.status !== 'Completed')
    const s = summarize(open, [], today)
    expect(s.completed).toBe(0)
    expect(s.fallback).toBe(0)
    expect(s.averageDaysOpen).toBeNull()
  })

  it('uses the audit entry time for an order completed in the app', () => {
    // WO-1001 was created 2026-11-02, completed 2026-11-07: 5 days
    const state = ordersReducer(sample, {
      type: 'move',
      id: 'WO-1001',
      status: 'Completed',
      at: localAt(2026, 11, 7, 23),
    })
    const s = summarize(state.orders, state.audit, today)
    expect(s.completed).toBe(3)
    expect(s.fallback).toBe(2)
    expect(s.averageDaysOpen).toBe(3)
  })

  it('ignores audit entries that are not a move to Completed', () => {
    const order = sample.orders.find((o) => o.id === 'WO-1004')!
    const audit = [
      { orderId: 'WO-1004', field: 'status', oldValue: 'New', newValue: 'Scheduled', at: localAt(2026, 12, 1) },
      { orderId: 'WO-1004', field: 'issue', oldValue: 'x', newValue: 'Completed', at: localAt(2026, 12, 1) },
      { orderId: 'WO-1008', field: 'status', oldValue: 'In Progress', newValue: 'Completed', at: localAt(2026, 12, 1) },
    ]
    const s = summarize([order], audit, today)
    expect(s.fallback).toBe(1)
    expect(s.averageDaysOpen).toBe(2)
  })

  it('takes the latest completion entry', () => {
    const order = sample.orders.find((o) => o.id === 'WO-1004')!
    const entry = (d: number) => ({
      orderId: 'WO-1004',
      field: 'status',
      oldValue: 'In Progress',
      newValue: 'Completed',
      at: localAt(2026, 11, d),
    })
    // created 2026-10-28; latest entry is 2026-11-03, so 6 days
    const s = summarize([order], [entry(1), entry(3)], today)
    expect(s.fallback).toBe(0)
    expect(s.averageDaysOpen).toBe(6)
  })
})
