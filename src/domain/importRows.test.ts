import { describe, expect, it } from 'vitest'
import sampleCsv from '../data/work-orders.csv?raw'
import { parseCsv } from './csv.ts'
import type { RawRow } from './csv.ts'
import { importRows } from './importRows.ts'

const base = {
  id: 'WO-1',
  customer: 'Acme',
  town: 'Newton',
  issue: 'No signal',
  priority: 'High',
  status: 'Scheduled',
  assigned_to: 'T. Nguyen',
  created: '2026-11-01',
  due: '2026-11-05',
}

const row = (overrides: Partial<typeof base> = {}): RawRow => ({ ...base, ...overrides })

describe('importRows', () => {
  it('loads a clean row with nothing in the report', () => {
    const { orders, report } = importRows([row()])
    expect(orders).toEqual([
      {
        id: 'WO-1',
        customer: 'Acme',
        town: 'Newton',
        issue: 'No signal',
        priority: 'High',
        status: 'Scheduled',
        assignedTo: 'T. Nguyen',
        created: '2026-11-01',
        due: '2026-11-05',
      },
    ])
    expect(report).toEqual({ read: 1, loaded: 1, rejected: 0, fixed: 0, flagged: 0, lines: [] })
  })

  it('keeps the first copy of a duplicate id and rejects the second', () => {
    const { orders, report } = importRows([
      row({ customer: 'First' }),
      row({ customer: 'Second' }),
    ])
    expect(orders.map((o) => o.customer)).toEqual(['First'])
    expect(report.rejected).toBe(1)
    expect(report.lines).toEqual([
      { row: 2, id: 'WO-1', field: 'id', raw: 'WO-1', result: 'Rejected: duplicate id' },
    ])
  })

  it('matches priority and status ignoring case and reports each fix', () => {
    const { orders, report } = importRows([row({ priority: 'medium', status: 'in progress' })])
    expect(orders[0].priority).toBe('Medium')
    expect(orders[0].status).toBe('In Progress')
    expect(report.fixed).toBe(2)
    expect(report.lines).toEqual([
      { row: 1, id: 'WO-1', field: 'priority', raw: 'medium', result: 'Fixed: case matched to Medium' },
      { row: 1, id: 'WO-1', field: 'status', raw: 'in progress', result: 'Fixed: case matched to In Progress' },
    ])
  })

  it('loads an empty priority as empty and flags it', () => {
    const { orders, report } = importRows([row({ priority: '' })])
    expect(orders[0].priority).toBe('')
    expect(report.flagged).toBe(1)
    expect(report.lines).toEqual([
      { row: 1, id: 'WO-1', field: 'priority', raw: '', result: 'Flagged: priority missing' },
    ])
  })

  it('converts an MM/DD/YYYY date and reports it', () => {
    const { orders, report } = importRows([row({ due: '11/08/2026' })])
    expect(orders[0].due).toBe('2026-11-08')
    expect(report.fixed).toBe(1)
    expect(report.lines).toEqual([
      { row: 1, id: 'WO-1', field: 'due', raw: '11/08/2026', result: 'Fixed: date converted to 2026-11-08' },
    ])
  })

  it('loads completed without technician unchanged and flags it', () => {
    const { orders, report } = importRows([row({ status: 'Completed', assigned_to: '' })])
    expect(orders[0].assignedTo).toBe('')
    expect(report.flagged).toBe(1)
    expect(report.lines).toEqual([
      { row: 1, id: 'WO-1', field: 'assigned_to', raw: '', result: 'Flagged: completed without technician' },
    ])
  })

  it('loads due before created unchanged and flags it', () => {
    const { orders, report } = importRows([row({ created: '2026-11-12', due: '2026-11-05' })])
    expect(orders[0].created).toBe('2026-11-12')
    expect(orders[0].due).toBe('2026-11-05')
    expect(report.lines).toEqual([
      { row: 1, id: 'WO-1', field: 'due', raw: '2026-11-05', result: 'Flagged: due before created' },
    ])
  })

  it('rejects an unknown status', () => {
    const { orders, report } = importRows([row({ status: 'Pending' })])
    expect(orders).toEqual([])
    expect(report.lines).toEqual([
      { row: 1, id: 'WO-1', field: 'status', raw: 'Pending', result: 'Rejected: unknown status' },
    ])
  })

  it('rejects an unreadable date', () => {
    const { orders, report } = importRows([row({ created: '2026-02-30' })])
    expect(orders).toEqual([])
    expect(report.lines).toEqual([
      { row: 1, id: 'WO-1', field: 'created', raw: '2026-02-30', result: 'Rejected: created unreadable' },
    ])
  })

  it('rejects an empty date', () => {
    const { report } = importRows([row({ due: '' })])
    expect(report.lines).toEqual([
      { row: 1, id: 'WO-1', field: 'due', raw: '', result: 'Rejected: due missing' },
    ])
  })

  it('rejects a missing id', () => {
    const { orders, report } = importRows([row({ id: '  ' })])
    expect(orders).toEqual([])
    expect(report.lines).toEqual([
      { row: 1, id: '', field: 'id', raw: '', result: 'Rejected: id missing' },
    ])
  })

  it('rejects an unknown priority instead of guessing', () => {
    const { report } = importRows([row({ priority: 'Urgent' })])
    expect(report.lines).toEqual([
      { row: 1, id: 'WO-1', field: 'priority', raw: 'Urgent', result: 'Rejected: unknown priority' },
    ])
  })

  it('reports only the rejection for a rejected row, not its fixes', () => {
    const { report } = importRows([row({ priority: 'low', status: 'Pending' })])
    expect(report.fixed).toBe(0)
    expect(report.lines.map((l) => l.result)).toEqual(['Rejected: unknown status'])
  })

  it('does not count a rejected row toward duplicates', () => {
    const { orders } = importRows([row({ status: 'Pending' }), row()])
    expect(orders).toHaveLength(1)
  })

  it('trims spaces on every field without reporting it', () => {
    const padded = Object.fromEntries(
      Object.entries(base).map(([k, v]) => [k, `  ${v} `]),
    )
    const { orders, report } = importRows([padded])
    expect(orders[0]).toEqual(importRows([row()]).orders[0])
    expect(report.lines).toEqual([])
  })

  it('treats a gap in the id sequence as fine', () => {
    const { report } = importRows([row({ id: 'WO-1006' }), row({ id: 'WO-1008' })])
    expect(report.loaded).toBe(2)
    expect(report.lines).toEqual([])
  })
})

describe('sample data', () => {
  const { orders, report } = importRows(parseCsv(sampleCsv))

  it('matches the spec 02 counts', () => {
    expect(report.read).toBe(10)
    expect(report.loaded).toBe(9)
    expect(report.rejected).toBe(1)
    expect(report.fixed).toBe(4)
    expect(report.flagged).toBe(3)
  })

  it('reports the 4 fixes on WO-1002 and WO-1006', () => {
    const fixes = report.lines
      .filter((l) => l.result.startsWith('Fixed'))
      .map((l) => [l.id, l.field])
    expect(fixes).toEqual([
      ['WO-1002', 'priority'],
      ['WO-1002', 'status'],
      ['WO-1006', 'status'],
      ['WO-1006', 'due'],
    ])
  })

  it('flags WO-1005, WO-1008 and WO-1010', () => {
    const flagged = report.lines
      .filter((l) => l.result.startsWith('Flagged'))
      .map((l) => l.id)
    expect(flagged).toEqual(['WO-1005', 'WO-1008', 'WO-1010'])
  })

  it('rejects the second WO-1002 as a duplicate', () => {
    const rejected = report.lines.filter((l) => l.result.startsWith('Rejected'))
    expect(rejected).toEqual([
      { row: 7, id: 'WO-1002', field: 'id', raw: 'WO-1002', result: 'Rejected: duplicate id' },
    ])
  })

  it('has WO-1002 once, as Medium and New', () => {
    const matches = orders.filter((o) => o.id === 'WO-1002')
    expect(matches).toHaveLength(1)
    expect(matches[0].priority).toBe('Medium')
    expect(matches[0].status).toBe('New')
  })

  it('has WO-1006 In Progress and due 2026-11-08', () => {
    const wo = orders.find((o) => o.id === 'WO-1006')
    expect(wo?.status).toBe('In Progress')
    expect(wo?.due).toBe('2026-11-08')
  })
})
