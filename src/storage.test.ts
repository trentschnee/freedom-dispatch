import { describe, expect, it } from 'vitest'
import { importSample } from './sample.ts'
import { STORAGE_KEY, loadSaved, saveState } from './storage.ts'

function memoryStorage() {
  const data = new Map<string, string>()
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  }
}

describe('storage', () => {
  it('returns null when nothing is saved', () => {
    expect(loadSaved(memoryStorage())).toBeNull()
  })

  it('round trips the saved state', () => {
    const storage = memoryStorage()
    const state = importSample()
    saveState(storage, state)
    expect(loadSaved(storage)).toEqual(state)
  })

  it('keeps edits across a reload', () => {
    const storage = memoryStorage()
    const state = importSample()
    const edited = {
      ...state,
      orders: state.orders.map((o) => (o.id === 'WO-1005' ? { ...o, priority: 'Low' as const } : o)),
    }
    saveState(storage, edited)
    expect(loadSaved(storage)?.orders.find((o) => o.id === 'WO-1005')?.priority).toBe('Low')
  })

  it('ignores bad JSON', () => {
    const storage = memoryStorage()
    storage.setItem(STORAGE_KEY, '{not json')
    expect(loadSaved(storage)).toBeNull()
  })

  it('ignores a different version', () => {
    const storage = memoryStorage()
    storage.setItem(STORAGE_KEY, JSON.stringify({ version: 0, orders: [], report: {} }))
    expect(loadSaved(storage)).toBeNull()
  })
})
