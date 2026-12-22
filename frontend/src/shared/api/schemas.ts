import { z } from 'zod'
import { matchTypes, taskPriorities, taskStatuses } from './types'

const isoInstant = z.string().datetime({ offset: true })

export const skillSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  description: z.string().nullable(),
})

export const developerSummarySchema = z.object({
  id: z.number().int().positive(),
  fullName: z.string(),
  email: z.string(),
})

export const taskSchema = z.object({
  id: z.number().int().positive(),
  version: z.number().int().nonnegative(),
  title: z.string(),
  description: z.string().nullable(),
  status: z.enum(taskStatuses),
  priority: z.enum(taskPriorities),
  assignee: developerSummarySchema.nullable(),
  requiredSkills: z.array(skillSchema),
  createdAt: isoInstant,
  updatedAt: isoInstant,
  assignedAt: isoInstant.nullable(),
  completedAt: isoInstant.nullable(),
})

export const developerSchema = z.object({
  id: z.number().int().positive(),
  version: z.number().int().nonnegative(),
  firstName: z.string(),
  lastName: z.string(),
  fullName: z.string(),
  email: z.string(),
  active: z.boolean(),
  skills: z.array(skillSchema),
  activeTaskCount: z.number().int().nonnegative(),
  createdAt: isoInstant,
  updatedAt: isoInstant,
})

export const pageSchema = <T extends z.ZodType>(item: T) => z.object({
  content: z.array(item),
  page: z.number().int().nonnegative(),
  size: z.number().int().positive(),
  totalElements: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
  last: z.boolean(),
})

export const candidateSchema = z.object({
  developerId: z.number().int().positive(),
  fullName: z.string(),
  email: z.string(),
  matchType: z.enum(matchTypes),
  matchedSkills: z.number().int().nonnegative(),
  requiredSkills: z.number().int().nonnegative(),
  activeTasks: z.number().int().nonnegative(),
})

export const assignmentResultSchema = z.object({
  taskId: z.number().int().positive(),
  assigneeId: z.number().int().positive(),
  assigneeEmail: z.string(),
  matchType: z.enum(matchTypes),
  matchingSkillsCount: z.number().int().nonnegative(),
  totalRequiredSkills: z.number().int().nonnegative(),
  developerTaskCount: z.number().int().nonnegative(),
  message: z.string(),
})

export const taskEventSchema = z.object({
  id: z.number().int().positive(),
  taskId: z.number().int().positive(),
  previousStatus: z.enum(taskStatuses).nullable(),
  newStatus: z.enum(taskStatuses),
  assigneeId: z.number().int().positive().nullable(),
  assigneeEmail: z.string().nullable(),
  occurredAt: isoInstant,
  comment: z.string().nullable(),
  taskVersion: z.number().int().nonnegative(),
})

export const skillUsageSchema = z.object({
  developersCount: z.number().int().nonnegative(),
  tasksCount: z.number().int().nonnegative(),
  inUse: z.boolean(),
})

export const taskStatisticsSchema = z.object({
  totalTasks: z.number().int().nonnegative(),
  byStatus: z.array(z.object({ status: z.enum(taskStatuses), count: z.number().int().nonnegative(), percent: z.number() })),
  byPriority: z.array(z.object({ priority: z.enum(taskPriorities), count: z.number().int().nonnegative(), percent: z.number() })),
  completionByPriority: z.array(z.object({
    priority: z.enum(taskPriorities),
    completedTasks: z.number().int().nonnegative(),
    avgHours: z.number().nullable(),
    minHours: z.number().nullable(),
    maxHours: z.number().nullable(),
  })),
})

export const unassignableTaskSchema = z.object({
  taskId: z.number().int().positive(),
  title: z.string(),
  priority: z.enum(taskPriorities),
  requiredSkillsCount: z.number().int().nonnegative(),
})

export const statusDurationSchema = z.object({
  status: z.enum(taskStatuses),
  timesEntered: z.number().int().nonnegative(),
  totalSeconds: z.number().int().nonnegative().nullable(),
  current: z.boolean(),
})

export const fieldErrorSchema = z.object({
  field: z.string(),
  message: z.string(),
  rejectedValue: z.unknown().optional(),
})

export const problemDetailSchema = z.object({
  type: z.string().optional(),
  title: z.string().optional(),
  status: z.number().optional(),
  detail: z.string().optional(),
  errorCode: z.string().optional(),
  timestamp: z.string().optional(),
  fieldErrors: z.array(fieldErrorSchema).optional(),
  resourceType: z.string().optional(),
  resourceId: z.union([z.number(), z.string()]).optional(),
  entityType: z.string().optional(),
  entityId: z.union([z.number(), z.string()]).optional(),
  field: z.string().optional(),
  value: z.string().optional(),
  reason: z.string().optional(),
  taskId: z.number().optional(),
  statusValue: z.string().optional(),
  currentStatus: z.string().optional(),
  targetStatus: z.string().optional(),
  developerId: z.number().optional(),
  developerEmail: z.string().optional(),
}).passthrough()
