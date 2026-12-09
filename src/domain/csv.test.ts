import { describe, expect, it } from 'vitest'
import { parseCsv } from './csv.ts'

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
