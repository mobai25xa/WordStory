import { apiRequest } from "@/lib/api/client"

export type Level = "zhongkao" | "gaokao" | "cet4" | "cet6" | "kaoyan"
export type StoryLength = "short" | "medium" | "long"

export interface UserMeResponse {
  id: string
  email: string
  nickname: string
  avatar_url?: string | null
  current_level: Level
  preferred_themes: string[]
  preferred_style: string
  preferred_length: StoryLength
  daily_word_goal: number
  words_per_story: number
  is_onboarding_complete: boolean
  streak_days: number
  last_study_date?: string | null
}

export interface UserPreferencesUpdateRequest {
  current_level?: Level
  preferred_themes?: string[]
  preferred_style?: string
  preferred_length?: StoryLength
  daily_word_goal?: number
  words_per_story?: number
}

export interface UserPreferencesUpdateResponse {
  current_level: Level
  preferred_themes: string[]
  preferred_style: string
  preferred_length: StoryLength
  daily_word_goal: number
  words_per_story: number
  is_onboarding_complete: boolean
}

export interface UserLlmSettingsResponse {
  api_base_url: string
  has_api_key: boolean
  api_key_masked?: string | null
  model: string
}

export interface UserLlmSettingsUpdateRequest {
  api_base_url: string
  api_key?: string
  model: string
}

export interface UserLlmModelsRequest {
  api_base_url: string
  api_key?: string
}

export interface UserLlmModelsResponse {
  api_base_url: string
  models: string[]
}

export interface VocabularyTestWord {
  id: string
  word: string
  pronunciation?: string | null
  meanings: Array<{ pos?: string; meaning_cn?: string; meaning_en?: string }>
}

export interface VocabularyTestResponse {
  items: VocabularyTestWord[]
  total: number
}

export interface VocabularyTestSubmitRequest {
  answers: Array<{
    word_id: string
    answer: "know" | "vague" | "unknown"
  }>
}

export interface VocabularyTestSubmitResponse {
  estimated_score: number
  recommended_level: Level
  answered_count: number
}

export function getMe(token: string): Promise<UserMeResponse> {
  return apiRequest<UserMeResponse>("/api/users/me", {}, token)
}

export function updatePreferences(
  payload: UserPreferencesUpdateRequest,
  token: string,
): Promise<UserPreferencesUpdateResponse> {
  return apiRequest<UserPreferencesUpdateResponse>(
    "/api/users/preferences",
    {
      method: "PUT",
      body: JSON.stringify(payload),
    },
    token,
  )
}

export function completeOnboarding(token: string): Promise<UserMeResponse> {
  return apiRequest<UserMeResponse>(
    "/api/users/onboarding/complete",
    { method: "POST" },
    token,
  )
}

export function getLlmSettings(token: string): Promise<UserLlmSettingsResponse> {
  return apiRequest<UserLlmSettingsResponse>("/api/users/llm-settings", {}, token)
}

export function updateLlmSettings(
  payload: UserLlmSettingsUpdateRequest,
  token: string,
): Promise<UserLlmSettingsResponse> {
  return apiRequest<UserLlmSettingsResponse>(
    "/api/users/llm-settings",
    {
      method: "PUT",
      body: JSON.stringify(payload),
    },
    token,
  )
}

export function listLlmModels(
  payload: UserLlmModelsRequest,
  token: string,
): Promise<UserLlmModelsResponse> {
  return apiRequest<UserLlmModelsResponse>(
    "/api/users/llm-settings/models",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    token,
  )
}

export function getVocabularyTestWords(token: string, count = 30): Promise<VocabularyTestResponse> {
  return apiRequest<VocabularyTestResponse>(
    `/api/users/vocabulary-test?count=${count}`,
    {},
    token,
  )
}

export function submitVocabularyTest(
  payload: VocabularyTestSubmitRequest,
  token: string,
): Promise<VocabularyTestSubmitResponse> {
  return apiRequest<VocabularyTestSubmitResponse>(
    "/api/users/vocabulary-test",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    token,
  )
}
