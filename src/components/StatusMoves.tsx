import { statusMoves } from '../domain/statusFlow.ts'
import type { Status, WorkOrder } from '../domain/workOrder.ts'

type Props = {
  order: WorkOrder
  onMove: (status: Status) => void
}

export function StatusMoves({ order, onMove }: Props) {
  const moves = statusMoves(order)
  if (moves.length === 0) return <p>No moves</p>

  return (
    <p className="moves">
      {moves.map(({ status, result }) =>
        result.ok ? (
          <button key={status} type="button" onClick={() => onMove(status)}>
            {status === 'Cancelled' ? 'Cancel' : `Move to ${status}`}
          </button>
        ) : (
          <span key={status}>
            {status}: {result.reason}
          </span>
        ),
      )}
    </p>
  )
}
