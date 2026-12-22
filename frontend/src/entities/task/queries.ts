import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '../../shared/api/queryKeys'
import { assignTask, autoAssignTask, changeTaskStatus, createTask, deleteTask, getTask, getTaskCandidates, getTaskHistory, getTaskStatistics, getTasks, getTaskStatusTime, getUnassignableTasks, getUnassignedTasks, unassignTask, updateTask } from './api'
import type { AssignTaskRequest, ChangeTaskStatusRequest, CreateTaskRequest, TaskListParams, UnassignTaskRequest, UpdateTaskRequest } from './api'

export function useTasks(params: TaskListParams, enabled = true) { return useQuery({ queryKey: queryKeys.tasks.list(params), queryFn: ({ signal }) => getTasks(params, signal), enabled, placeholderData: (previous) => previous }) }
export function useTask(id: number | null) { return useQuery({ queryKey: id === null ? [...queryKeys.tasks.all, 'none'] : queryKeys.tasks.detail(id), queryFn: ({ signal }) => getTask(id!, signal), enabled: id !== null }) }
export function useTaskHistory(id: number | null) { return useQuery({ queryKey: id === null ? [...queryKeys.tasks.all, 'history', 'none'] : queryKeys.tasks.history(id), queryFn: ({ signal }) => getTaskHistory(id!, signal), enabled: id !== null }) }
export function useTaskStatusTime(id: number | null) { return useQuery({ queryKey: id === null ? [...queryKeys.tasks.all, 'status-time', 'none'] : queryKeys.tasks.statusTime(id), queryFn: ({ signal }) => getTaskStatusTime(id!, signal), enabled: id !== null }) }
export function useUnassignableTasks() { return useQuery({ queryKey: queryKeys.reports.unassignable(), queryFn: ({ signal }) => getUnassignableTasks(signal) }) }
export function useTaskStatistics() { return useQuery({ queryKey: queryKeys.reports.statistics(), queryFn: ({ signal }) => getTaskStatistics(signal) }) }
export function useUnassignedTasks() { return useQuery({ queryKey: queryKeys.tasks.unassigned(), queryFn: ({ signal }) => getUnassignedTasks(signal) }) }
export function useTaskCandidates(id: number | null, limit = 5, enabled = true) { return useQuery({ queryKey: id === null ? [...queryKeys.tasks.all, 'candidates', 'none'] : queryKeys.tasks.candidates(id, limit), queryFn: ({ signal }) => getTaskCandidates(id!, limit, signal), enabled: id !== null && enabled }) }
async function refreshTask(client: ReturnType<typeof useQueryClient>, taskId: number, task?: Awaited<ReturnType<typeof getTask>>) {
  if (task) client.setQueryData(queryKeys.tasks.detail(taskId), task)
  await Promise.all([client.invalidateQueries({ queryKey: queryKeys.tasks.lists() }), client.invalidateQueries({ queryKey: queryKeys.tasks.history(taskId) }), client.invalidateQueries({ queryKey: queryKeys.tasks.statusTime(taskId) }), client.invalidateQueries({ queryKey: queryKeys.tasks.unassigned() }), client.invalidateQueries({ queryKey: [...queryKeys.tasks.all, 'candidates', taskId] }), client.invalidateQueries({ queryKey: queryKeys.developers.lists() }), client.invalidateQueries({ queryKey: queryKeys.reports.all })])
  if (!task) await client.invalidateQueries({ queryKey: queryKeys.tasks.detail(taskId) })
}
export function useCreateTask() {
  const client = useQueryClient()
  return useMutation({ mutationFn: (data: CreateTaskRequest) => createTask(data), onSuccess: async (task) => { client.setQueryData(queryKeys.tasks.detail(task.id), task); await client.invalidateQueries({ queryKey: queryKeys.tasks.lists() }); await client.invalidateQueries({ queryKey: queryKeys.tasks.unassigned() }); await client.invalidateQueries({ queryKey: queryKeys.developers.lists() }); await client.invalidateQueries({ queryKey: queryKeys.reports.all }) } })
}
export function useUpdateTask() { const client = useQueryClient(); return useMutation({ mutationFn: ({ id, data }: { id: number; data: UpdateTaskRequest }) => updateTask(id, data), onSuccess: async (task) => refreshTask(client, task.id, task) }) }
export function useChangeTaskStatus() { const client = useQueryClient(); return useMutation({ mutationFn: ({ id, data }: { id: number; data: ChangeTaskStatusRequest }) => changeTaskStatus(id, data), onSuccess: async (task) => refreshTask(client, task.id, task) }) }
export function useAssignTask() { const client = useQueryClient(); return useMutation({ mutationFn: ({ id, data }: { id: number; data: AssignTaskRequest }) => assignTask(id, data), onSuccess: async (task) => refreshTask(client, task.id, task) }) }
export function useUnassignTask() { const client = useQueryClient(); return useMutation({ mutationFn: ({ id, data }: { id: number; data: UnassignTaskRequest }) => unassignTask(id, data), onSuccess: async (task) => refreshTask(client, task.id, task) }) }
export function useAutoAssignTask() { const client = useQueryClient(); return useMutation({ mutationFn: (id: number) => autoAssignTask(id), onSuccess: async (result) => { await refreshTask(client, result.taskId); await client.invalidateQueries({ queryKey: [...queryKeys.tasks.all, 'candidates', result.taskId] }) } }) }
export function useDeleteTask() { const client = useQueryClient(); return useMutation({ mutationFn: (id: number) => deleteTask(id), onSuccess: async (_data, id) => { client.removeQueries({ queryKey: queryKeys.tasks.detail(id) }); client.removeQueries({ queryKey: queryKeys.tasks.history(id) }); client.removeQueries({ queryKey: queryKeys.tasks.statusTime(id) }); await client.invalidateQueries({ queryKey: queryKeys.tasks.lists() }); await client.invalidateQueries({ queryKey: queryKeys.tasks.unassigned() }); await client.invalidateQueries({ queryKey: queryKeys.reports.all }) } }) }
