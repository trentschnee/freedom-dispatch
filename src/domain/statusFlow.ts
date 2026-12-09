import { STATUSES } from './workOrder.ts'
import type { Status, WorkOrder } from './workOrder.ts'

// The one forward step allowed from each status. Completed and Cancelled
// have nowhere to go except Cancelled (handled separately).
const FORWARD: Record<Status, Status | null> = {
  New: 'Scheduled',
  Scheduled: 'In Progress',
  'In Progress': 'Completed',
  Completed: null,
  Cancelled: null,
}

export type Transition = { ok: true } | { ok: false; reason: string }

export const NEEDS_TECHNICIAN = 'Assign a technician first'
export const KEEP_TECHNICIAN = 'A Completed order keeps its technician'

// Clearing the technician on a Completed order. An imported Completed order
// that never had one (WO-1008) has nothing to remove, so blank is fine there.
export function removesTechnician(order: WorkOrder, nextAssignedTo: string): boolean {
  return (
    order.status === 'Completed' && order.assignedTo.trim() !== '' && nextAssignedTo.trim() === ''
  )
}

export function canTransition(order: WorkOrder, next: Status): Transition {
  const from = order.status
  if (next === from) return { ok: false, reason: `Already ${from}` }
  if (from === 'Cancelled') return { ok: false, reason: 'Cancelled is final' }
  if (next === 'Cancelled') return { ok: true }
  if (STATUSES.indexOf(next) < STATUSES.indexOf(from)) {
    return { ok: false, reason: 'Cannot go back' }
  }
  if (FORWARD[from] !== next) return { ok: false, reason: 'Cannot skip a step' }
  if (next === 'Completed' && order.assignedTo.trim() === '') {
    return { ok: false, reason: NEEDS_TECHNICIAN }
  }
  return { ok: true }
}

export type StatusMove = { status: Status; result: Transition }

// What the screen should show for an order: the next step and Cancel, each
// with its verdict. Moves that could never apply (back, skip) aren't listed.
export function statusMoves(order: WorkOrder): StatusMove[] {
  const candidates: Status[] = []
  const forward = FORWARD[order.status]
  if (forward) candidates.push(forward)
  if (order.status !== 'Cancelled') candidates.push('Cancelled')
  return candidates.map((status) => ({ status, result: canTransition(order, status) }))
}
