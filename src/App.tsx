import { useEffect, useReducer, useState } from 'react'
import { AuditLog } from './components/AuditLog.tsx'
import { ImportReport } from './components/ImportReport.tsx'
import { StatusMoves } from './components/StatusMoves.tsx'
import { WorkOrderTable } from './components/WorkOrderTable.tsx'
import { initialState, ordersReducer } from './domain/orders.ts'
import type { Status } from './domain/workOrder.ts'
import { importSample } from './sample.ts'
import { loadSaved, saveState } from './storage.ts'
import './App.css'

function App() {
  // first run imports the bundled CSV, later runs read what was saved
  const [state, dispatch] = useReducer(
    ordersReducer,
    null,
    () => loadSaved(localStorage) ?? initialState(importSample()),
  )
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = state.orders.find((o) => o.id === selectedId)

  useEffect(() => {
    saveState(localStorage, state)
  }, [state])

  function handleReset() {
    if (!window.confirm('Reset to sample data? All saved changes will be lost.')) return
    dispatch({ type: 'load', data: importSample() })
  }

  function handleMove(id: string, status: Status) {
    dispatch({ type: 'move', id, status, at: new Date().toISOString() })
  }

  return (
    <main>
      <h1>Work orders</h1>
      <p>
        <button type="button" onClick={handleReset}>
          Reset to sample data
        </button>
      </p>
      <WorkOrderTable orders={state.orders} onSelect={setSelectedId} />
      {selected && (
        <section>
          <h2>
            {selected.id}: {selected.status}
          </h2>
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
