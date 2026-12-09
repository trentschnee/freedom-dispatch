import type { WorkOrder } from './workOrder.ts'

export type Flag = {
  field: 'priority' | 'assigned_to' | 'due'
  message: string
}

// Derived from the current data every time, so a flag goes away as soon as
// the order is corrected. Never store these.
export function flagsFor(order: WorkOrder): Flag[] {
  const flags: Flag[] = []
  if (order.priority === '') {
    flags.push({ field: 'priority', message: 'priority missing' })
  }
  if (order.status === 'Completed' && order.assignedTo === '') {
    flags.push({ field: 'assigned_to', message: 'completed without technician' })
  }
  // ISO text sorts the same as the dates it represents
  if (order.due < order.created) {
    flags.push({ field: 'due', message: 'due before created' })
  }
  return flags
}

// Kept out of flagsFor because it depends on the day, and the import report
// shouldn't change just because time passed. today is local YYYY-MM-DD.
export function isPastDue(order: WorkOrder, today: string): boolean {
  if (order.status === 'Completed' || order.status === 'Cancelled') return false
  return order.due < today
}
