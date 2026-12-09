import { useEffect, useState } from 'react'
import { ImportReport } from './components/ImportReport.tsx'
import { WorkOrderTable } from './components/WorkOrderTable.tsx'
import { importSample } from './sample.ts'
import { loadSaved, saveState } from './storage.ts'
import './App.css'

function App() {
  // first run imports the bundled CSV, later runs read what was saved
  const [state, setState] = useState(() => loadSaved(localStorage) ?? importSample())

  useEffect(() => {
    saveState(localStorage, state)
  }, [state])

  function handleReset() {
    if (!window.confirm('Reset to sample data? All saved changes will be lost.')) return
    setState(importSample())
  }

  return (
    <main>
      <h1>Work orders</h1>
      <p>
        <button type="button" onClick={handleReset}>
          Reset to sample data
        </button>
      </p>
      <WorkOrderTable orders={state.orders} />
      <ImportReport report={state.report} />
    </main>
  )
}

export default App
