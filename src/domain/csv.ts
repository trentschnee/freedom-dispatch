import Papa from 'papaparse'
import type { WorkOrder } from './workOrder.ts'

export type RawRow = Record<string, string | undefined>

export function parseCsv(text: string): RawRow[] {
  const result = Papa.parse<RawRow>(text, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (h) => h.trim(),
  })
  return result.data
}

// Same columns and order as the import file
export const EXPORT_COLUMNS = [
  'id',
  'customer',
  'town',
  'issue',
  'priority',
  'status',
  'assigned_to',
  'created',
  'due',
]

// Papaparse handles quoting, so commas and quotes in a name don't break the file
export function toCsv(orders: WorkOrder[]): string {
  return Papa.unparse({
    fields: EXPORT_COLUMNS,
    data: orders.map((o) => [
      o.id,
      o.customer,
      o.town,
      o.issue,
      o.priority,
      o.status,
      o.assignedTo,
      o.created,
      o.due,
    ]),
  })
}
