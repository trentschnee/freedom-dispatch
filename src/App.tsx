import { useEffect, useReducer, useState } from 'react'
import { AuditLog } from './components/AuditLog.tsx'
import { ImportReport } from './components/ImportReport.tsx'
import { OrderForm } from './components/OrderForm.tsx'
import { StatusMoves } from './components/StatusMoves.tsx'
import { Summary } from './components/Summary.tsx'
import { WorkOrderList } from './components/WorkOrderList.tsx'
import { todayIso } from './domain/dates.ts'
import { blankValues, nextId, technicians, valuesFrom } from './domain/orderForm.ts'
import { initialState, ordersReducer } from './domain/orders.ts'
import type { Status } from './domain/workOrder.ts'
import { importSample } from './sample.ts'
import { loadSaved, saveState } from './storage.ts'
import './App.css'

type FormState = null | { mode: 'create'; created: string } | { mode: 'edit'; id: string }

function App() {
  // first run imports the bundled CSV, later runs read what was saved
  const [state, dispatch] = useReducer(
    ordersReducer,
    null,
    () => loadSaved(localStorage) ?? initialState(importSample()),
  )
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>(null)
  const selected = state.orders.find((o) => o.id === selectedId)
  const editing = form?.mode === 'edit' ? state.orders.find((o) => o.id === form.id) : undefined
  const today = todayIso()

  useEffect(() => {
    saveState(localStorage, state)
  }, [state])

  function handleReset() {
    if (!window.confirm('Reset to sample data? All saved changes will be lost.')) return
    setForm(null)
    dispatch({ type: 'load', data: importSample() })
  }

  function handleMove(id: string, status: Status) {
    dispatch({ type: 'move', id, status, at: new Date().toISOString() })
  }

  function renderForm() {
    if (form?.mode === 'create') {
      const id = nextId(state.orders)
      return (
        <section>
          <h2>New work order</h2>
          <OrderForm
            key="new"
            id={id}
            created={form.created}
            initial={blankValues()}
            technicians={technicians(state.orders)}
            onSave={(changes) => {
              dispatch({
                type: 'create',
                order: { id, created: form.created, status: 'New', ...changes },
                at: new Date().toISOString(),
              })
              setForm(null)
            }}
            onCancel={() => setForm(null)}
          />
        </section>
      )
    }
    if (editing) {
      return (
        <section>
          <h2>Edit {editing.id}</h2>
          <OrderForm
            key={editing.id}
            id={editing.id}
            created={editing.created}
            initial={valuesFrom(editing)}
            technicians={technicians(state.orders)}
            original={editing}
            onSave={(changes) => {
              dispatch({ type: 'edit', id: editing.id, changes, at: new Date().toISOString() })
              setForm(null)
            }}
            onCancel={() => setForm(null)}
          />
        </section>
      )
    }
    return null
  }

  return (
    <main>
      <h1>Work orders</h1>
      <p>
        <button type="button" onClick={() => setForm({ mode: 'create', created: today })}>
          New work order
        </button>{' '}
        <button type="button" onClick={handleReset}>
          Reset to sample data
        </button>
      </p>
      {renderForm()}
      <Summary orders={state.orders} audit={state.audit} today={today} />
      <WorkOrderList orders={state.orders} today={today} onSelect={setSelectedId} />
      {selected && (
        <section>
          <h2>
            {selected.id}: {selected.status}
          </h2>
          <p>
            <button type="button" onClick={() => setForm({ mode: 'edit', id: selected.id })}>
              Edit
            </button>
          </p>
          <StatusMoves order={selected} onMove={(status) => handleMove(selected.id, status)} />
          <h3>Log</h3>
          <AuditLog audit={state.audit} orderId={selected.id} />
        </section>
      )}
      <ImportReport report={state.report} />
    </main>
  )
}

export default App
