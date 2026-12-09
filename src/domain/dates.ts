// Dates stay YYYY-MM-DD text end to end. The only Dates in here are todayIso
// reading the clock and localDateOf reading an audit timestamp; stored
// YYYY-MM-DD text is never parsed into a Date or compared as one.

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/
const US = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) return isLeapYear(year) ? 29 : 28
  return [4, 6, 9, 11].includes(month) ? 30 : 31
}

function isRealDate(year: number, month: number, day: number): boolean {
  return month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month)
}

export function isValidIsoDate(s: string): boolean {
  const m = ISO.exec(s)
  if (!m) return false
  return isRealDate(Number(m[1]), Number(m[2]), Number(m[3]))
}

export type NormalizedDate = { value: string; converted: boolean }

// Accepts YYYY-MM-DD as is, or MM/DD/YYYY converted to YYYY-MM-DD.
// Returns null when the text can't be read as a real date.
export function normalizeDate(raw: string): NormalizedDate | null {
  if (isValidIsoDate(raw)) return { value: raw, converted: false }

  const m = US.exec(raw)
  if (!m) return null
  const month = Number(m[1])
  const day = Number(m[2])
  const year = Number(m[3])
  if (!isRealDate(year, month, day)) return null

  const value = `${m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`
  return { value, converted: true }
}

// Local date, not toISOString(): that one is UTC and rolls over to tomorrow
// in the evening here.
export function todayIso(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

// Audit timestamps are UTC (toISOString). Take the local day so a job
// finished in the evening counts on the day it was finished.
export function localDateOf(at: string): string {
  return todayIso(new Date(at))
}

// Day number counted from 1970-01-01 (days-from-civil), integer math only
function dayNumber(iso: string): number {
  let year = Number(iso.slice(0, 4))
  const month = Number(iso.slice(5, 7))
  const day = Number(iso.slice(8, 10))
  if (month <= 2) year -= 1
  const era = Math.floor(year / 400)
  const yoe = year - era * 400
  const doy = Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy
  return era * 146097 + doe - 719468
}

// Whole days from one YYYY-MM-DD to another, negative if to is earlier
export function daysBetween(from: string, to: string): number {
  return dayNumber(to) - dayNumber(from)
}
