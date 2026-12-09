import { describe, expect, it } from 'vitest'
import { daysBetween, isValidIsoDate, localDateOf, normalizeDate, todayIso } from './dates.ts'

describe('isValidIsoDate', () => {
  it('accepts real dates', () => {
    expect(isValidIsoDate('2026-11-08')).toBe(true)
    expect(isValidIsoDate('2028-02-29')).toBe(true)
  })

  it('rejects impossible or badly shaped dates', () => {
    expect(isValidIsoDate('2026-13-01')).toBe(false)
    expect(isValidIsoDate('2026-02-29')).toBe(false)
    expect(isValidIsoDate('2026-04-31')).toBe(false)
    expect(isValidIsoDate('2026-1-08')).toBe(false)
    expect(isValidIsoDate('')).toBe(false)
  })
})

describe('normalizeDate', () => {
  it('passes ISO dates through unchanged', () => {
    expect(normalizeDate('2026-11-08')).toEqual({ value: '2026-11-08', converted: false })
  })

  it('reads MM/DD/YYYY as month/day/year', () => {
    expect(normalizeDate('11/08/2026')).toEqual({ value: '2026-11-08', converted: true })
  })

  it('pads single digit month and day', () => {
    expect(normalizeDate('1/5/2026')).toEqual({ value: '2026-01-05', converted: true })
  })

  it('handles leap years', () => {
    expect(normalizeDate('02/29/2028')).toEqual({ value: '2028-02-29', converted: true })
    expect(normalizeDate('02/29/2026')).toBeNull()
  })

  it('returns null for unreadable text', () => {
    expect(normalizeDate('02/30/2026')).toBeNull()
    expect(normalizeDate('2026-13-01')).toBeNull()
    expect(normalizeDate('13/01/2026')).toBeNull()
    expect(normalizeDate('next tuesday')).toBeNull()
    expect(normalizeDate('2026/11/08')).toBeNull()
  })
})

describe('todayIso', () => {
  it('uses the local date, even late in the evening', () => {
    expect(todayIso(new Date(2026, 11, 9, 23, 30))).toBe('2026-12-09')
  })

  it('pads single digit month and day', () => {
    expect(todayIso(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
})

describe('daysBetween', () => {
  it('counts whole days', () => {
    expect(daysBetween('2026-11-02', '2026-11-02')).toBe(0)
    expect(daysBetween('2026-10-28', '2026-10-30')).toBe(2)
    expect(daysBetween('2026-10-30', '2026-11-02')).toBe(3)
    expect(daysBetween('2026-11-05', '2026-11-02')).toBe(-3)
  })

  it('handles February and year ends', () => {
    expect(daysBetween('2028-02-28', '2028-03-01')).toBe(2)
    expect(daysBetween('2026-02-28', '2026-03-01')).toBe(1)
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1)
    expect(daysBetween('2026-01-01', '2027-01-01')).toBe(365)
    expect(daysBetween('1970-01-01', '2000-03-01')).toBe(11017)
  })
})

describe('localDateOf', () => {
  it('uses the local day of the timestamp', () => {
    expect(localDateOf(new Date(2026, 10, 7, 23, 30).toISOString())).toBe('2026-11-07')
    expect(localDateOf(new Date(2026, 10, 7, 0, 15).toISOString())).toBe('2026-11-07')
  })
})
