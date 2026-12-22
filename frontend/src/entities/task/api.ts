import { z } from 'zod'
import { buildQuery, jsonBody, requestJson } from '../../shared/api/client'
import { assignmentResultSchema, candidateSchema, pageSchema, statusDurationSchema, taskEventSchema, taskSchema, taskStatisticsSchema, unassignableTaskSchema } from '../../shared/api/schemas'
import type { AssignmentResult, CandidateResponse, PageResponse, StatusDurationResponse, TaskEventResponse, TaskPriority, TaskResponse, TaskStatus, TaskStatisticsResponse, UnassignableTaskResponse } from '../../shared/api/types'
export type TaskListParams = { status?: TaskStatus; priority?: TaskPriority; assigneeId?: number; q?: string; page: number; size: number; sort?: string }
export type CreateTaskRequest = { title: string; description: string | null; priority: TaskPriority; skillIds: number[] }
export type UpdateTaskRequest = { version: number; title?: string; description?: string; priority?: TaskPriority; skillIds?: number[] }
export type ChangeTaskStatusRequest = { version: number; newStatus: TaskStatus; comment?: string }
export type AssignTaskRequest = { version: number; developerId: number; comment?: string }
export type UnassignTaskRequest = { version: number; comment?: string }
export function getTasks(params: TaskListParams, signal?: AbortSignal): Promise<PageResponse<TaskResponse>> { return requestJson(`/tasks${buildQuery({ ...params, sort: params.sort ?? 'createdAt,desc' })}`, pageSchema(taskSchema), { signal }) }
export function getTask(id: number, signal?: AbortSignal): Promise<TaskResponse> { return requestJson(`/tasks/${id}`, taskSchema, { signal }) }
export function createTask(data: CreateTaskRequest): Promise<TaskResponse> { return requestJson('/tasks', taskSchema, { method: 'POST', body: jsonBody(data) }) }
export function updateTask(id: number, data: UpdateTaskRequest): Promise<TaskResponse> { return requestJson(`/tasks/${id}`, taskSchema, { method: 'PATCH', body: jsonBody(data) }) }
export function changeTaskStatus(id: number, data: ChangeTaskStatusRequest): Promise<TaskResponse> { return requestJson(`/tasks/${id}/status`, taskSchema, { method: 'PATCH', body: jsonBody(data) }) }
export function getTaskHistory(id: number, signal?: AbortSignal): Promise<TaskEventResponse[]> { return requestJson(`/tasks/${id}/history`, taskEventSchema.array(), { signal }) }
export function getTaskStatusTime(id: number, signal?: AbortSignal): Promise<StatusDurationResponse[]> { return requestJson(`/reports/tasks/${id}/status-time`, statusDurationSchema.array(), { signal }) }
export function deleteTask(id: number): Promise<undefined> { return requestJson(`/tasks/${id}`, z.undefined(), { method: 'DELETE' }) }
export function getUnassignableTasks(signal?: AbortSignal): Promise<UnassignableTaskResponse[]> { return requestJson('/reports/tasks/unassignable', unassignableTaskSchema.array(), { signal }) }
export function getTaskStatistics(signal?: AbortSignal): Promise<TaskStatisticsResponse> { return requestJson('/reports/tasks/statistics', taskStatisticsSchema, { signal }) }
export function getUnassignedTasks(signal?: AbortSignal): Promise<TaskResponse[]> { return requestJson('/tasks/unassigned', taskSchema.array(), { signal }) }
export function getTaskCandidates(id: number, limit = 5, signal?: AbortSignal): Promise<CandidateResponse[]> { return requestJson(`/tasks/${id}/candidates${buildQuery({ limit })}`, candidateSchema.array(), { signal }) }
export function assignTask(id: number, data: AssignTaskRequest): Promise<TaskResponse> { return requestJson(`/tasks/${id}/assign`, taskSchema, { method: 'POST', body: jsonBody(data) }) }
export function autoAssignTask(id: number): Promise<AssignmentResult> { return requestJson(`/tasks/${id}/auto-assign`, assignmentResultSchema, { method: 'POST' }) }
export function unassignTask(id: number, data: UnassignTaskRequest): Promise<TaskResponse> { return requestJson(`/tasks/${id}/assignee${buildQuery({ version: data.version, comment: data.comment })}`, taskSchema, { method: 'DELETE' }) }
