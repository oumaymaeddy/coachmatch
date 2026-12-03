export type Member = {
  id: string
  name: string
  email: string
  paid_at: string | null
  coach_id: string | null
  coach_name: string | null
}

export const UNREACHABLE_MESSAGE =
  'Cannot reach the CoachMatch API. Check that it is running (npm run dev in api/) and try again.'

export class ApiError extends Error {
  /** HTTP status, or null when the API could not be reached at all. */
  status: number | null

  constructor(message: string, status: number | null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(`/api${path}`, init)
  } catch {
    throw new ApiError(UNREACHABLE_MESSAGE, null)
  }

  // When the API is down, the Vite proxy answers with a non-JSON error page.
  let body: unknown
  try {
    body = await res.json()
  } catch {
    throw new ApiError(UNREACHABLE_MESSAGE, null)
  }

  if (!res.ok) {
    const message =
      body && typeof body === 'object' && 'error' in body && typeof body.error === 'string'
        ? body.error
        : `Request failed (HTTP ${res.status})`
    throw new ApiError(message, res.status)
  }
  return body as T
}

export function fetchMembers(): Promise<Member[]> {
  return request<Member[]>('/members')
}

export function assignCoach(memberId: string): Promise<{ member_id: string; coach_id: string }> {
  return request(`/members/${encodeURIComponent(memberId)}/assign-coach`, { method: 'POST' })
}
