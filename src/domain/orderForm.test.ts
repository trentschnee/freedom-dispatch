import { describe, expect, it } from 'vitest'
import { importSample } from '../sample.ts'
import { blankValues, nextId, technicians, validateOrderForm, valuesFrom } from './orderForm.ts'
import type { FormValues } from './orderForm.ts'
import { initialState, ordersReducer } from './orders.ts'
import { KEEP_TECHNICIAN } from './statusFlow.ts'
import type { WorkOrder } from './workOrder.ts'

const AT = '2026-12-09T15:00:00.000Z'
const TODAY = '2026-12-09'

const orders = importSample().orders

const find = (list: WorkOrder[], id: string) => {
  const found = list.find((o) => o.id === id)
  if (!found) throw new Error(`${id} missing`)
  return found
}

const filled: FormValues = {
  customer: 'Prairie Vet Clinic',
  town: 'Newton',
  issue: 'No dial tone',
  priority: 'Medium',
  assignedTo: '',
  due: '2026-12-12',
}

describe('validateOrderForm', () => {
  it('shows the required errors for a blank form', () => {
    const result = validateOrderForm(blankValues(), { created: TODAY })
    expect(result).toEqual({
      ok: false,
      errors: {
        customer: 'Required',
        town: 'Required',
        issue: 'Required',
        priority: 'Choose a priority',
        due: 'Required',
      },
    })
  })

  it('treats whitespace as blank and trims what passes', () => {
    const blank = validateOrderForm({ ...filled, customer: '   ', town: '\t' }, { created: TODAY })
    expect(blank.ok).toBe(false)
    if (!blank.ok) expect(blank.errors).toEqual({ customer: 'Required', town: 'Required' })

    const padded = validateOrderForm(
      { ...filled, customer: '  Prairie Vet Clinic ', assignedTo: ' D. Ortiz ' },
      { created: TODAY },
    )
    expect(padded).toEqual({
      ok: true,
      changes: { ...filled, customer: 'Prairie Vet Clinic', assignedTo: 'D. Ortiz' },
    })
  })

  it('refuses a due date before created', () => {
    const result = validateOrderForm({ ...filled, due: '2026-12-08' }, { created: TODAY })
    expect(result).toEqual({
      ok: false,
      errors: { due: 'Due cannot be before created (2026-12-09)' },
    })
    expect(validateOrderForm({ ...filled, due: TODAY }, { created: TODAY }).ok).toBe(true)
  })

  it('refuses a date that does not exist', () => {
    const result = validateOrderForm({ ...filled, due: '2027-02-30' }, { created: TODAY })
    expect(result).toEqual({ ok: false, errors: { due: 'Not a real date' } })
  })

  it('makes WO-1005 pick a priority', () => {
    const o = find(orders, 'WO-1005')
    const ctx = { created: o.created, original: o }
    expect(validateOrderForm(valuesFrom(o), ctx)).toEqual({
      ok: false,
      errors: { priority: 'Choose a priority' },
    })
    expect(validateOrderForm({ ...valuesFrom(o), priority: 'High' }, ctx).ok).toBe(true)
  })

  it('refuses removing the technician from WO-1004', () => {
    const o = find(orders, 'WO-1004')
    const result = validateOrderForm(
      { ...valuesFrom(o), assignedTo: '' },
      { created: o.created, original: o },
    )
    expect(result).toEqual({ ok: false, errors: { assignedTo: KEEP_TECHNICIAN } })
  })

  it('lets WO-1008 stay without a technician', () => {
    const o = find(orders, 'WO-1008')
    expect(validateOrderForm(valuesFrom(o), { created: o.created, original: o }).ok).toBe(true)
  })
})

describe('nextId', () => {
  it('is WO-1011 for the sample', () => {
    expect(nextId(orders)).toBe('WO-1011')
  })

  it('starts at WO-1001 with no orders', () => {
    expect(nextId([])).toBe('WO-1001')
  })
})

describe('technicians', () => {
  it('lists each name once, sorted', () => {
    expect(technicians(orders)).toEqual(['D. Ortiz', 'T. Nguyen'])
  })
})

describe('form through the reducer', () => {
  it('creates WO-1011 as New', () => {
    const state = initialState(importSample())
    const result = validateOrderForm(filled, { created: TODAY })
    if (!result.ok) throw new Error('expected a valid form')

    const id = nextId(state.orders)
    const next = ordersReducer(state, {
      type: 'create',
      order: { id, created: TODAY, status: 'New', ...result.changes },
      at: AT,
    })
    expect(find(next.orders, 'WO-1011')).toMatchObject({ status: 'New', created: TODAY })
    expect(next.audit).toHaveLength(1)
  })

  it('writes no audit entry when an edit changes nothing', () => {
    const state = initialState(importSample())
    const o = find(state.orders, 'WO-1003')
    const result = validateOrderForm(valuesFrom(o), { created: o.created, original: o })
    if (!result.ok) throw new Error('expected a valid form')

    const next = ordersReducer(state, { type: 'edit', id: o.id, changes: result.changes, at: AT })
    expect(next).toBe(state)
    expect(next.audit).toEqual([])
  })
})
