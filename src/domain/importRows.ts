import type { RawRow } from './csv.ts'
import { normalizeDate } from './dates.ts'
import { flagsFor } from './flags.ts'
import { PRIORITIES, STATUSES } from './workOrder.ts'
import type { Priority, Status, WorkOrder } from './workOrder.ts'

export type ReportLine = {
  row: number // 1-based data row, header not counted
  id: string
  field: string
  raw: string
  result: string
}

export type ImportReport = {
  read: number
  loaded: number
  rejected: number
  fixed: number // field fixes, not rows
  flagged: number // rows with at least one flag
  lines: ReportLine[]
}

export type ImportResult = {
  orders: WorkOrder[]
  report: ImportReport
}

type Fix = { field: string; raw: string; result: string }

class Rejection {
  field: string
  raw: string
  reason: string
  constructor(field: string, raw: string, reason: string) {
    this.field = field
    this.raw = raw
    this.reason = reason
  }
}

function matchIgnoringCase<T extends string>(
  raw: string,
  allowed: readonly T[],
): T | undefined {
  const lower = raw.toLowerCase()
  return allowed.find((v) => v.toLowerCase() === lower)
}

function readStatus(raw: string, fixes: Fix[]): Status {
  const status = matchIgnoringCase(raw, STATUSES)
  if (!status) throw new Rejection('status', raw, 'unknown status')
  if (status !== raw) {
    fixes.push({ field: 'status', raw, result: `Fixed: case matched to ${status}` })
  }
  return status
}

function readPriority(raw: string, fixes: Fix[]): Priority | '' {
  // empty is allowed and gets flagged later; never guess a value
  if (raw === '') return ''
  const priority = matchIgnoringCase(raw, PRIORITIES)
  if (!priority) throw new Rejection('priority', raw, 'unknown priority')
  if (priority !== raw) {
    fixes.push({ field: 'priority', raw, result: `Fixed: case matched to ${priority}` })
  }
  return priority
}

function readDate(field: string, raw: string, fixes: Fix[]): string {
  if (raw === '') throw new Rejection(field, raw, `${field} missing`)
  const date = normalizeDate(raw)
  if (!date) throw new Rejection(field, raw, `${field} unreadable`)
  if (date.converted) {
    fixes.push({ field, raw, result: `Fixed: date converted to ${date.value}` })
  }
  return date.value
}

function readRow(r: Record<string, string>, fixes: Fix[]): WorkOrder {
  return {
    id: r.id,
    customer: r.customer,
    town: r.town,
    issue: r.issue,
    priority: readPriority(r.priority, fixes),
    status: readStatus(r.status, fixes),
    assignedTo: r.assigned_to,
    created: readDate('created', r.created, fixes),
    due: readDate('due', r.due, fixes),
  }
}

const COLUMNS = [
  'id',
  'customer',
  'town',
  'issue',
  'priority',
  'status',
  'assigned_to',
  'created',
  'due',
] as const

function trimRow(raw: RawRow): Record<string, string> {
  const out: Record<string, string> = {}
  for (const col of COLUMNS) out[col] = (raw[col] ?? '').trim()
  return out
}

export function importRows(rows: RawRow[]): ImportResult {
  const orders: WorkOrder[] = []
  const lines: ReportLine[] = []
  const seenIds = new Set<string>()
  let rejected = 0
  let fixed = 0
  let flagged = 0

  rows.forEach((raw, i) => {
    const row = i + 1
    const r = trimRow(raw)

    const reject = (field: string, value: string, reason: string) => {
      rejected++
      lines.push({
        row,
        id: r.id,
        field,
        raw: value,
        result: `Rejected: ${reason}`,
      })
    }

    if (r.id === '') return reject('id', r.id, 'id missing')
    if (seenIds.has(r.id)) return reject('id', r.id, 'duplicate id')

    const fixes: Fix[] = []
    let order: WorkOrder
    try {
      order = readRow(r, fixes)
    } catch (e) {
      if (e instanceof Rejection) return reject(e.field, e.raw, e.reason)
      throw e
    }

    seenIds.add(order.id)
    orders.push(order)
    fixed += fixes.length
    for (const f of fixes) lines.push({ row, id: order.id, ...f })

    const flags = flagsFor(order)
    if (flags.length > 0) flagged++
    for (const flag of flags) {
      lines.push({
        row,
        id: order.id,
        field: flag.field,
        raw: r[flag.field],
        result: `Flagged: ${flag.message}`,
      })
    }
  })

  return {
    orders,
    report: {
      read: rows.length,
      loaded: orders.length,
      rejected,
      fixed,
      flagged,
      lines,
    },
  }
}
