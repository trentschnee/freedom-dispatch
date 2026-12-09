import { describe, expect, it } from 'vitest'
import sampleCsv from '../data/work-orders.csv?raw'
import { EXPORT_COLUMNS, parseCsv, toCsv } from './csv.ts'
import { importRows } from './importRows.ts'
import { applyListQuery, emptyQuery } from './listQuery.ts'
import type { WorkOrder } from './workOrder.ts'

describe('parseCsv', () => {
  it('keeps commas inside quoted fields', () => {
    const rows = parseCsv('id,customer\nWO-1,"Smith, J."\n')
    expect(rows).toEqual([{ id: 'WO-1', customer: 'Smith, J.' }])
  })

  it('trims header names', () => {
    const rows = parseCsv(' id , customer \nWO-1,Acme\n')
    expect(rows).toEqual([{ id: 'WO-1', customer: 'Acme' }])
  })

  it('skips blank lines', () => {
    const rows = parseCsv('id,customer\nWO-1,Acme\n\n   \nWO-2,Beta\n')
    expect(rows.map((r) => r.id)).toEqual(['WO-1', 'WO-2'])
  })
})

describe('toCsv', () => {
  const { orders } = importRows(parseCsv(sampleCsv))
  const lines = (text: string) => text.split(/\r?\n/)

  it('writes the same header as the import file', () => {
    expect(lines(toCsv([]))[0]).toBe(lines(sampleCsv)[0])
    expect(lines(toCsv([]))[0]).toBe(EXPORT_COLUMNS.join(','))
  })

  it('quotes a field with a comma and a quote', () => {
    const order: WorkOrder = { ...orders[0], customer: 'Smith, "Bud" & Sons' }
    const text = toCsv([order])
    expect(text).toContain('"Smith, ""Bud"" & Sons"')
    expect(parseCsv(text)[0].customer).toBe('Smith, "Bud" & Sons')
  })

  it('exports the filtered list: status Scheduled is a header and 3 rows', () => {
    const shown = applyListQuery(orders, { ...emptyQuery, status: 'Scheduled' })
    expect(lines(toCsv(shown))).toHaveLength(4)
  })

  it('exports 9 rows with no filters, and reads back with the same values', () => {
    const shown = applyListQuery(orders, emptyQuery)
    const text = toCsv(shown)
    expect(lines(text)).toHaveLength(10)
    const back = importRows(parseCsv(text))
    expect(back.orders).toEqual(shown)
    expect(back.report.rejected).toBe(0)
    expect(back.report.fixed).toBe(0)
  })
})
