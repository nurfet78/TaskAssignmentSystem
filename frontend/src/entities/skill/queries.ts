import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '../../shared/api/queryKeys'
import { createSkill, deleteSkill, getSkillUsage, getSkills, updateSkill } from './api'
import type { CreateSkillRequest, SkillListParams, UpdateSkillRequest } from './api'

export function useSkills(params: SkillListParams) {
  return useQuery({
    queryKey: queryKeys.skills.list(params),
    queryFn: ({ signal }) => getSkills(params, signal),
    placeholderData: (previous) => previous,
  })
}

export function useSkillUsage(id: number | null) {
  return useQuery({
    queryKey: id === null ? [...queryKeys.skills.all, 'usage', 'none'] : queryKeys.skills.usage(id),
    queryFn: ({ signal }) => getSkillUsage(id!, signal),
    enabled: id !== null,
  })
}

export function useCreateSkill() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateSkillRequest) => createSkill(data),
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: queryKeys.skills.all }),
  })
}

export function useUpdateSkill() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateSkillRequest }) => updateSkill(id, data),
    onSuccess: async (skill) => {
      queryClient.setQueryData(queryKeys.skills.detail(skill.id), skill)
      await queryClient.invalidateQueries({ queryKey: queryKeys.skills.lists() })
    },
  })
}

export function useDeleteSkill() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => deleteSkill(id),
    onSuccess: async (_data, id) => {
      queryClient.removeQueries({ queryKey: queryKeys.skills.detail(id) })
      queryClient.removeQueries({ queryKey: queryKeys.skills.usage(id) })
      await queryClient.invalidateQueries({ queryKey: queryKeys.skills.lists() })
    },
  })
}
