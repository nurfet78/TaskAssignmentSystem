import { z } from 'zod'
import { ApiRequestError } from './errors'

const API_BASE = '/api/v1'

function isJsonContentType(value: string | null): boolean {
  return value?.includes('application/json') === true || value?.includes('application/problem+json') === true
}

async function readPayload(response: Response): Promise<unknown> {
  if (response.status === 204 || response.headers.get('content-length') === '0') return undefined
  const text = await response.text()
  if (!text) return undefined
  if (!isJsonContentType(response.headers.get('content-type'))) return text

  try {
    return JSON.parse(text) as unknown
  } catch {
    return text
  }
}

export async function requestJson<T>(path: string, schema: z.ZodType<T>, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json, application/problem+json')
  if (init.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE}${path}`, { ...init, headers })
  } catch (error) {
    throw error
  }

  const payload = await readPayload(response)
  if (!response.ok) throw new ApiRequestError(response.status, payload)

  const parsed = schema.safeParse(payload)
  if (!parsed.success) {
    throw new ApiRequestError(response.status, {
      type: '/error/invalid_response',
      status: response.status,
    })
  }
  return parsed.data
}

export function buildQuery(params: Record<string, string | number | boolean | null | undefined>): string {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue
    query.set(key, String(value))
  }
  const serialized = query.toString()
  return serialized ? `?${serialized}` : ''
}

export function jsonBody(data: unknown): string {
  return JSON.stringify(data)
}
