import sampleCsv from './data/work-orders.csv?raw'
import { parseCsv } from './domain/csv.ts'
import { importRows } from './domain/importRows.ts'
import type { ImportResult } from './domain/importRows.ts'

export function importSample(): ImportResult {
  return importRows(parseCsv(sampleCsv))
}
