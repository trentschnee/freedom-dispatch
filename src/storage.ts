import type { AppState } from './domain/orders.ts'

export const STORAGE_KEY = 'freedom-dispatch:v1'
const VERSION = 1

type Saved = { version: number } & AppState

// Returns null for anything we can't trust (missing, bad JSON, old version)
// so the caller falls back to a fresh import.
export function loadSaved(storage: Pick<Storage, 'getItem'>): AppState | null {
  const text = storage.getItem(STORAGE_KEY)
  if (text === null) return null
  try {
    const saved = JSON.parse(text) as Partial<Saved>
    if (saved.version !== VERSION || !saved.orders || !saved.report) return null
    // saves from before the audit log existed have no entries to keep
    const audit = Array.isArray(saved.audit) ? saved.audit : []
    return { orders: saved.orders, report: saved.report, audit }
  } catch {
    return null
  }
}

export function saveState(storage: Pick<Storage, 'setItem'>, state: AppState): void {
  const saved: Saved = { version: VERSION, ...state }
  storage.setItem(STORAGE_KEY, JSON.stringify(saved))
}
