import Papa from 'papaparse'

export type RawRow = Record<string, string | undefined>

export function parseCsv(text: string): RawRow[] {
  const result = Papa.parse<RawRow>(text, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (h) => h.trim(),
  })
  return result.data
}
