export const reportCategories = [
  'wellbeing',
  'awaab',
  'condensation',
  'mould',
  'cold',
  'heating',
  'leaks',
  'locks',
  'fire',
  'other',
] as const

export type ReportCategory = (typeof reportCategories)[number]

export const reportStatuses = [
  'new',
  'viewed',
  'prioritised',
  'assigned',
  'in_progress',
  'resolved',
  'closed',
] as const

export type ReportStatus = (typeof reportStatuses)[number]

export const reportPriorities = [
  'routine',
  'priority',
  'urgent',
  'emergency',
] as const

export type ReportPriority = (typeof reportPriorities)[number]

export const wellbeingLevels = ['none', 'monitor', 'support', 'urgent'] as const

export type WellbeingLevel = (typeof wellbeingLevels)[number]

export const awaabLevels = ['none', 'suspected', 'active'] as const

export type AwaabLevel = (typeof awaabLevels)[number]

export const userRoles = ['tenant', 'manager'] as const

export type UserRole = (typeof userRoles)[number]

export const categoryLabels: Record<ReportCategory, string> = {
  wellbeing: 'Wellbeing concern',
  awaab: "Awaab's Law risk",
  condensation: 'Condensation',
  mould: 'Mould or damp',
  cold: 'Cold home',
  heating: 'Heating system',
  leaks: 'Water or leaks',
  locks: 'Doors, locks or access',
  fire: 'Fire safety',
  other: 'Other issue',
}

export const categoryDescriptions: Record<ReportCategory, string> = {
  wellbeing: 'Let your manager know if your home is affecting your health or safety.',
  awaab: 'Flag damp and mould conditions that need fast oversight.',
  condensation: 'Report persistent moisture, streaming windows or damp air.',
  mould: 'Tell us where mould is appearing and how quickly it is spreading.',
  cold: 'Report rooms that are unsafe, draughty or difficult to keep warm.',
  heating: 'Raise faults with boilers, radiators, heat pumps or hot water.',
  leaks: 'Report water ingress, plumbing faults and active leaks.',
  locks: 'Access, communal entry, lock or door safety issues.',
  fire: 'Emergency lighting, alarms, doors and other fire safety concerns.',
  other: 'Anything else your property manager needs to action.',
}

export const statusLabels: Record<ReportStatus, string> = {
  new: 'New',
  viewed: 'Viewed',
  prioritised: 'Prioritised',
  assigned: 'Assigned',
  in_progress: 'In progress',
  resolved: 'Resolved',
  closed: 'Closed',
}

export const priorityLabels: Record<ReportPriority, string> = {
  routine: 'Routine',
  priority: 'Priority',
  urgent: 'Urgent',
  emergency: 'Emergency',
}

export const wellbeingLabels: Record<WellbeingLevel, string> = {
  none: 'No immediate wellbeing impact',
  monitor: 'Affecting comfort or routine',
  support: 'Needs support from the management team',
  urgent: 'Immediate health or safety concern',
}

export const awaabLabels: Record<AwaabLevel, string> = {
  none: 'No Awaab risk flagged',
  suspected: 'Possible damp or mould risk',
  active: 'Active damp or mould health risk',
}

export const pipelineSteps: Array<ReportStatus> = [
  'new',
  'viewed',
  'prioritised',
  'assigned',
  'in_progress',
  'resolved',
  'closed',
]

export function splitName(name: string | undefined) {
  const safe = (name ?? '').trim()
  if (!safe) {
    return { firstName: 'Resident', lastName: '' }
  }
  const [firstName, ...rest] = safe.split(/\s+/)
  return {
    firstName,
    lastName: rest.join(' '),
  }
}

export function fullName(firstName: string, lastName?: string | null) {
  return `${firstName} ${lastName ?? ''}`.trim()
}

export function derivePriority(input: {
  category: ReportCategory
  wellbeingImpact: WellbeingLevel
  awaabRisk: AwaabLevel
}): ReportPriority {
  if (input.category === 'fire') {
    return 'emergency'
  }
  if (input.awaabRisk === 'active' || input.wellbeingImpact === 'urgent') {
    return 'urgent'
  }
  if (
    input.category === 'cold' ||
    input.category === 'heating' ||
    input.category === 'awaab' ||
    input.wellbeingImpact === 'support'
  ) {
    return 'priority'
  }
  return 'routine'
}

export function buildReportTitle(input: {
  category: ReportCategory
  room?: string | null
  title?: string | null
}) {
  const explicit = input.title?.trim()
  if (explicit) {
    return explicit
  }
  const label = categoryLabels[input.category]
  if (input.room?.trim()) {
    return `${label} · ${input.room.trim()}`
  }
  return label
}

export function formatAddress(input: {
  line1: string
  line2?: string | null
  city: string
  postcode: string
}) {
  return [input.line1, input.line2, input.city, input.postcode]
    .filter(Boolean)
    .join(', ')
}
