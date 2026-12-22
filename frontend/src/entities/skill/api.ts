import { z } from 'zod'
import { buildQuery, jsonBody, requestJson } from '../../shared/api/client'
import { pageSchema, skillSchema, skillUsageSchema } from '../../shared/api/schemas'
import type { PageResponse, SkillResponse, SkillUsageResponse } from '../../shared/api/types'

export type SkillListParams = {
  q?: string
  page: number
  size: number
  sort?: string
}

export type CreateSkillRequest = {
  name: string
  description: string | null
}

export type UpdateSkillRequest = {
  name?: string | null
  description?: string | null
}

export function getSkills(params: SkillListParams, signal?: AbortSignal): Promise<PageResponse<SkillResponse>> {
  return requestJson(`/skills${buildQuery({ ...params })}`, pageSchema(skillSchema), { signal })
}

export function createSkill(data: CreateSkillRequest): Promise<SkillResponse> {
  return requestJson('/skills', skillSchema, { method: 'POST', body: jsonBody(data) })
}

export function updateSkill(id: number, data: UpdateSkillRequest): Promise<SkillResponse> {
  return requestJson(`/skills/${id}`, skillSchema, { method: 'PATCH', body: jsonBody(data) })
}

export function getSkillUsage(id: number, signal?: AbortSignal): Promise<SkillUsageResponse> {
  return requestJson(`/skills/${id}/usage`, skillUsageSchema, { signal })
}

export function deleteSkill(id: number): Promise<undefined> {
  return requestJson(`/skills/${id}`, z.undefined(), { method: 'DELETE' })
}
