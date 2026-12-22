import { z } from 'zod'
import { buildQuery, jsonBody, requestJson } from '../../shared/api/client'
import { developerSchema, pageSchema } from '../../shared/api/schemas'
import type { DeveloperResponse, PageResponse } from '../../shared/api/types'

export type DeveloperListParams = {
  activeOnly: boolean
  q?: string
  page: number
  size: number
  sort?: string
}

export type CreateDeveloperRequest = {
  firstName: string
  lastName: string
  email: string
  skillIds?: number[]
}

export type UpdateDeveloperRequest = {
  version: number
  firstName?: string
  lastName?: string
  active?: boolean
  skillIds?: number[]
}

export type ChangeEmailRequest = {
  version: number
  newEmail: string
}

export function getDevelopers(params: DeveloperListParams, signal?: AbortSignal): Promise<PageResponse<DeveloperResponse>> {
  return requestJson(`/developers${buildQuery({ ...params, sort: params.sort ?? 'id' })}`, pageSchema(developerSchema), { signal })
}

export function getDeveloper(id: number, signal?: AbortSignal): Promise<DeveloperResponse> {
  return requestJson(`/developers/${id}`, developerSchema, { signal })
}

export function createDeveloper(data: CreateDeveloperRequest): Promise<DeveloperResponse> {
  return requestJson('/developers', developerSchema, { method: 'POST', body: jsonBody(data) })
}

export function updateDeveloper(id: number, data: UpdateDeveloperRequest): Promise<DeveloperResponse> {
  return requestJson(`/developers/${id}`, developerSchema, { method: 'PATCH', body: jsonBody(data) })
}

export function changeDeveloperEmail(id: number, data: ChangeEmailRequest): Promise<DeveloperResponse> {
  return requestJson(`/developers/${id}/email`, developerSchema, { method: 'PATCH', body: jsonBody(data) })
}

export function getDeveloperTaskCount(id: number, signal?: AbortSignal): Promise<number> {
  return requestJson(`/developers/${id}/task-count`, z.number().int().nonnegative(), { signal })
}
