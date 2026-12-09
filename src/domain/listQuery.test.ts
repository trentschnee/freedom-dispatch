import { describe, expect, it } from 'vitest'
import sampleCsv from '../data/work-orders.csv?raw'
import { parseCsv } from './csv.ts'
import { isPastDue } from './flags.ts'
import { importRows } from './importRows.ts'
import { applyListQuery, emptyQuery, MISSING_PRIORITY } from './listQuery.ts'
import type { ListQuery } from './listQuery.ts'

const { orders } = importRows(parseCsv(sampleCsv))

const ids = (query: Partial<ListQuery>) =>
  applyListQuery(orders, { ...emptyQuery, ...query }).map((o) => o.id)

describe('applyListQuery', () => {
  it('filters by status', () => {
    expect(ids({ status: 'Scheduled' }).sort()).toEqual(['WO-1003', 'WO-1005', 'WO-1010'])
  })

  it('searches the technician, ignoring case and padding', () => {
    const expected = ['WO-1004', 'WO-1005', 'WO-1010']
    expect(ids({ search: 'ortiz' }).sort()).toEqual(expected)
    expect(ids({ search: 'ORTIZ' }).sort()).toEqual(expected)
    expect(ids({ search: '  ortiz ' }).sort()).toEqual(expected)
  })

  it('searches id, customer, town and issue', () => {
    expect(ids({ search: 'wo-1009' })).toEqual(['WO-1009'])
    expect(ids({ search: 'maple' })).toEqual(['WO-1002'])
    expect(ids({ search: 'mcpherson' })).toEqual(['WO-1008'])
    expect(ids({ search: 'router' })).toEqual(['WO-1005'])
  })

  it('filters priority (missing) to blank priority', () => {
    expect(ids({ priority: MISSING_PRIORITY })).toEqual(['WO-1005'])
  })

  it('filters by priority and town', () => {
    expect(ids({ priority: 'Low' }).sort()).toEqual(['WO-1003', 'WO-1009'])
    expect(ids({ town: 'Buhler' }).sort()).toEqual(['WO-1001', 'WO-1006'])
  })

  it('sorts by due ascending and descending', () => {
    const asc = [
      'WO-1004',
      'WO-1008',
      'WO-1001',
      'WO-1010',
      'WO-1006',
      'WO-1005',
      'WO-1002',
      'WO-1003',
      'WO-1009',
    ]
    expect(ids({})).toEqual(asc)
    expect(ids({ sort: 'desc' })).toEqual([...asc].reverse())
  })

  it('combines search, filters and sort', () => {
    expect(ids({ town: 'Hutchinson', status: 'Scheduled' })).toEqual(['WO-1005'])
    expect(ids({ search: 'ortiz', status: 'Scheduled', sort: 'desc' })).toEqual([
      'WO-1005',
      'WO-1010',
    ])
  })

  it('does not change the input array', () => {
    const before = orders.map((o) => o.id)
    applyListQuery(orders, { ...emptyQuery, sort: 'desc' })
    expect(orders.map((o) => o.id)).toEqual(before)
  })
})

describe('past due on the sample', () => {
  it('never flags WO-1004, WO-1008 or WO-1009', () => {
    for (const id of ['WO-1004', 'WO-1008', 'WO-1009']) {
      const order = orders.find((o) => o.id === id)!
      expect(isPastDue(order, '2099-01-01')).toBe(false)
    }
  })
})
