import { z } from 'zod'

export const taskStatuses = ['NEW', 'IN_PROGRESS', 'DONE', 'CANCELLED'] as const
export const taskPriorities = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const
export const matchTypes = ['FULL', 'PARTIAL'] as const

export type TaskStatus = (typeof taskStatuses)[number]
export type TaskPriority = (typeof taskPriorities)[number]
export type MatchType = (typeof matchTypes)[number]

export type SkillResponse = {
  id: number
  name: string
  description: string | null
}

export type DeveloperSummary = {
  id: number
  fullName: string
  email: string
}

export type TaskResponse = {
  id: number
  version: number
  title: string
  description: string | null
  status: TaskStatus
  priority: TaskPriority
  assignee: DeveloperSummary | null
  requiredSkills: SkillResponse[]
  createdAt: string
  updatedAt: string
  assignedAt: string | null
  completedAt: string | null
}

export type DeveloperResponse = {
  id: number
  version: number
  firstName: string
  lastName: string
  fullName: string
  email: string
  active: boolean
  skills: SkillResponse[]
  activeTaskCount: number
  createdAt: string
  updatedAt: string
}

export type PageResponse<T> = {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  last: boolean
}

export type CandidateResponse = {
  developerId: number
  fullName: string
  email: string
  matchType: MatchType
  matchedSkills: number
  requiredSkills: number
  activeTasks: number
}

export type AssignmentResult = {
  taskId: number
  assigneeId: number
  assigneeEmail: string
  matchType: MatchType
  matchingSkillsCount: number
  totalRequiredSkills: number
  developerTaskCount: number
  message: string
}

export type TaskEventResponse = {
  id: number
  taskId: number
  previousStatus: TaskStatus | null
  newStatus: TaskStatus
  assigneeId: number | null
  assigneeEmail: string | null
  occurredAt: string
  comment: string | null
  taskVersion: number
}

export type SkillUsageResponse = {
  developersCount: number
  tasksCount: number
  inUse: boolean
}

export type TaskStatusShare = { status: TaskStatus; count: number; percent: number }
export type PriorityShare = { priority: TaskPriority; count: number; percent: number }
export type PriorityCompletionStats = {
  priority: TaskPriority
  completedTasks: number
  avgHours: number | null
  minHours: number | null
  maxHours: number | null
}
export type TaskStatisticsResponse = {
  totalTasks: number
  byStatus: TaskStatusShare[]
  byPriority: PriorityShare[]
  completionByPriority: PriorityCompletionStats[]
}
export type UnassignableTaskResponse = {
  taskId: number
  title: string
  priority: TaskPriority
  requiredSkillsCount: number
}
export type StatusDurationResponse = {
  status: TaskStatus
  timesEntered: number
  totalSeconds: number | null
  current: boolean
}

export type FieldError = {
  field: string
  message: string
  rejectedValue?: unknown
}

export type ProblemDetail = {
  type?: string
  title?: string
  status?: number
  detail?: string
  errorCode?: string
  timestamp?: string
  fieldErrors?: FieldError[]
  resourceType?: string
  resourceId?: number | string
  entityType?: string
  entityId?: number | string
  field?: string
  value?: string
  reason?: string
  taskId?: number
  statusValue?: string
  currentStatus?: string
  targetStatus?: string
  developerId?: number
  developerEmail?: string
}

export const pageResponseSchema = <T extends z.ZodType>(item: T) => z.object({
  content: z.array(item),
  page: z.number().int(),
  size: z.number().int(),
  totalElements: z.number(),
  totalPages: z.number().int(),
  last: z.boolean(),
})
