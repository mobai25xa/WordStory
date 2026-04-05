import { apiRequest } from "@/lib/api/client"

export interface UserBrief {
  id: string
  email: string
  nickname: string
  avatar_url?: string | null
}

export interface TokenResponse {
  access_token: string
  token_type: string
  user: UserBrief
}

export interface RegisterPayload {
  email: string
  password: string
  nickname: string
}

export interface LoginPayload {
  email: string
  password: string
}

export function register(payload: RegisterPayload): Promise<TokenResponse> {
  return apiRequest<TokenResponse>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export function login(payload: LoginPayload): Promise<TokenResponse> {
  return apiRequest<TokenResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}
