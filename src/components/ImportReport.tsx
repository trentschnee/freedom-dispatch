import type { ImportReport as Report } from '../domain/importRows.ts'

type Props = { report: Report }

export function ImportReport({ report }: Props) {
  return (
    <section>
      <h2>Import report</h2>
      <p>
        {report.read} read, {report.loaded} loaded, {report.rejected} rejected,{' '}
        {report.fixed} fixed, {report.flagged} flagged
      </p>
      {report.lines.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Row</th>
              <th>ID</th>
              <th>Field</th>
              <th>Raw value</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            {report.lines.map((line, i) => (
              <tr key={i}>
                <td>{line.row}</td>
                <td>{line.id}</td>
                <td>{line.field}</td>
                <td>{line.raw === '' ? <em>(empty)</em> : line.raw}</td>
                <td>{line.result}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
