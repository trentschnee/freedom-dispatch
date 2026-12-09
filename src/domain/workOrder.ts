export const PRIORITIES = ['High', 'Medium', 'Low'] as const
export type Priority = (typeof PRIORITIES)[number]

export const STATUSES = [
  'New',
  'Scheduled',
  'In Progress',
  'Completed',
  'Cancelled',
] as const
export type Status = (typeof STATUSES)[number]

// created/due are always YYYY-MM-DD text, compare them as strings
export type WorkOrder = {
  id: string
  customer: string
  town: string
  issue: string
  priority: Priority | ''
  status: Status
  assignedTo: string
  created: string
  due: string
}
