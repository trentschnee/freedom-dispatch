import { logFor } from '../domain/orders.ts'
import type { AuditEntry } from '../domain/orders.ts'

type Props = {
  audit: AuditEntry[]
  orderId: string
}

export function AuditLog({ audit, orderId }: Props) {
  const entries = logFor(audit, orderId)
  if (entries.length === 0) return <p>No changes logged.</p>

  return (
    <table>
      <thead>
        <tr>
          <th>Time</th>
          <th>Field</th>
          <th>Old</th>
          <th>New</th>
        </tr>
      </thead>
      <tbody>
        {entries.map((e, i) => (
          <tr key={i}>
            {/* stored as an ISO timestamp, shown in local time */}
            <td>{new Date(e.at).toLocaleString()}</td>
            <td>{e.field}</td>
            <td>{e.oldValue === '' ? <em>(empty)</em> : e.oldValue}</td>
            <td>{e.newValue}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
