import { describe, expect, it } from 'vitest'
import { initialState, ordersReducer } from './domain/orders.ts'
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
    const state = initialState(importSample())
    saveState(storage, state)
    expect(loadSaved(storage)).toEqual(state)
  })

  it('keeps edits and their audit entries across a reload', () => {
    const storage = memoryStorage()
    const edited = ordersReducer(initialState(importSample()), {
      type: 'edit',
      id: 'WO-1005',
      changes: { priority: 'Low' },
      at: '2026-12-09T15:00:00.000Z',
    })
    saveState(storage, edited)
    const loaded = loadSaved(storage)
    expect(loaded?.orders.find((o) => o.id === 'WO-1005')?.priority).toBe('Low')
    expect(loaded?.audit).toEqual(edited.audit)
    expect(loaded?.audit).toHaveLength(1)
  })

  it('loads a save from before the audit log with an empty log', () => {
    const storage = memoryStorage()
    storage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, ...importSample() }))
    expect(loadSaved(storage)?.audit).toEqual([])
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
