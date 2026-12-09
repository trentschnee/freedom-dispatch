import { useState } from 'react'
import type { FormEvent } from 'react'
import { validateOrderForm } from '../domain/orderForm.ts'
import type { FormErrors, FormValues } from '../domain/orderForm.ts'
import type { EditableField } from '../domain/orders.ts'
import { PRIORITIES } from '../domain/workOrder.ts'
import type { WorkOrder } from '../domain/workOrder.ts'

type Props = {
  id: string
  created: string
  initial: FormValues
  technicians: string[]
  original?: WorkOrder
  onSave: (changes: Pick<WorkOrder, EditableField>) => void
  onCancel: () => void
}

export function OrderForm({ id, created, initial, technicians, original, onSave, onCancel }: Props) {
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<FormErrors>({})

  function set(field: keyof FormValues, value: string) {
    setValues((v) => ({ ...v, [field]: value }))
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const result = validateOrderForm(values, { created, original })
    if (!result.ok) {
      setErrors(result.errors)
      return
    }
    onSave(result.changes)
  }

  const error = (field: keyof FormValues) =>
    errors[field] ? <span className="error">{errors[field]}</span> : null

  return (
    <form className="order-form" onSubmit={handleSubmit} noValidate>
      <p>ID: {id}</p>
      <p>Created: {created}</p>
      <p>Status: {original ? original.status : 'New'}</p>

      <label>
        Customer{' '}
        <input value={values.customer} onChange={(e) => set('customer', e.target.value)} />
        {error('customer')}
      </label>
      <label>
        Town <input value={values.town} onChange={(e) => set('town', e.target.value)} />
        {error('town')}
      </label>
      <label>
        Issue <input value={values.issue} onChange={(e) => set('issue', e.target.value)} />
        {error('issue')}
      </label>
      <label>
        Priority{' '}
        <select value={values.priority} onChange={(e) => set('priority', e.target.value)}>
          <option value="">Choose…</option>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        {error('priority')}
      </label>
      <label>
        Technician{' '}
        <input
          list="technicians"
          value={values.assignedTo}
          onChange={(e) => set('assignedTo', e.target.value)}
        />
        {error('assignedTo')}
      </label>
      <datalist id="technicians">
        {technicians.map((t) => (
          <option key={t} value={t} />
        ))}
      </datalist>
      <label>
        Due <input type="date" value={values.due} onChange={(e) => set('due', e.target.value)} />
        {error('due')}
      </label>

      <p>
        <button type="submit">Save</button>{' '}
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </p>
    </form>
  )
}
