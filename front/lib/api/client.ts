const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000"

export class ApiError extends Error {
  status: number
  code?: string

  constructor(message: string, status: number, code?: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
  token?: string,
): Promise<T> {
  const headers = new Headers(init.headers)
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json")
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`)
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  })

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`
    let code: string | undefined
    try {
      const payload = await response.json()
      message = payload?.error?.message ?? payload?.message ?? message
      code = payload?.error?.code
    } catch {
      // Keep default message if body is not JSON.
    }
    throw new ApiError(message, response.status, code)
  }

  return (await response.json()) as T
}

export const authTokenKey = "wordstory_access_token"

export function setAuthToken(token: string): void {
  if (typeof window === "undefined") return
  window.localStorage.setItem(authTokenKey, token)
}

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null
  return window.localStorage.getItem(authTokenKey)
}

export function clearAuthToken(): void {
  if (typeof window === "undefined") return
  window.localStorage.removeItem(authTokenKey)
}
