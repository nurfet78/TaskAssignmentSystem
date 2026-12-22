import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '../../shared/api/queryKeys'
import { changeDeveloperEmail, createDeveloper, getDeveloper, getDeveloperTaskCount, getDevelopers, updateDeveloper } from './api'
import type { ChangeEmailRequest, CreateDeveloperRequest, DeveloperListParams, UpdateDeveloperRequest } from './api'

export function useDevelopers(params: DeveloperListParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.developers.list(params),
    queryFn: ({ signal }) => getDevelopers(params, signal),
    enabled,
    placeholderData: (previous) => previous,
  })
}

export function useDeveloper(id: number | null) {
  return useQuery({
    queryKey: id === null ? [...queryKeys.developers.all, 'none'] : queryKeys.developers.byId(id),
    queryFn: ({ signal }) => getDeveloper(id!, signal),
    enabled: id !== null,
  })
}

export function useDeveloperTaskCount(id: number | null) {
  return useQuery({
    queryKey: id === null ? [...queryKeys.developers.all, 'task-count', 'none'] : queryKeys.developers.taskCount(id),
    queryFn: ({ signal }) => getDeveloperTaskCount(id!, signal),
    enabled: id !== null,
  })
}

export function useCreateDeveloper() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateDeveloperRequest) => createDeveloper(data),
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: queryKeys.developers.all }),
  })
}

export function useUpdateDeveloper() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateDeveloperRequest }) => updateDeveloper(id, data),
    onSuccess: async (developer) => {
      queryClient.setQueryData(queryKeys.developers.byId(developer.id), developer)
      await queryClient.invalidateQueries({ queryKey: queryKeys.developers.lists() })
      await queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all })
    },
  })
}

export function useChangeDeveloperEmail() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: ChangeEmailRequest }) => changeDeveloperEmail(id, data),
    onSuccess: async (developer) => {
      queryClient.setQueryData(queryKeys.developers.byId(developer.id), developer)
      await queryClient.invalidateQueries({ queryKey: queryKeys.developers.lists() })
      await queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all })
    },
  })
}
