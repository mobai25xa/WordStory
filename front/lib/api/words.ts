import { apiRequest } from "@/lib/api/client"
import type { Level } from "@/lib/api/users"

export interface InitUserWordsResponse {
  level: Level
  total_candidate_words: number
  created_user_words: number
  existing_user_words: number
}

export interface UserWordStatsResponse {
  total: number
  mastered: number
  reviewing: number
  learning: number
  unknown: number
  due_today: number
  due_tomorrow: number
}

export interface UserWordBrief {
  word_id: string
  word: string
  pronunciation?: string | null
  meanings: Array<{ pos?: string; meaning_cn?: string; meaning_en?: string }>
  level: Level
  status: "unknown" | "learning" | "reviewing" | "mastered"
  familiarity: number
  next_review_date?: string | null
  times_seen: number
  times_correct: number
  times_wrong: number
}

export interface UserWordDetailResponse {
  id: string
  user_id: string
  word_id: string
  status: "unknown" | "learning" | "reviewing" | "mastered"
  familiarity: number
  ease_factor: number
  interval_days: number
  repetitions: number
  next_review_date?: string | null
  times_seen: number
  times_correct: number
  times_wrong: number
  word: {
    id: string
    word: string
    pronunciation?: string | null
    meanings: Array<{ pos?: string; meaning_cn?: string; meaning_en?: string }>
    example_sentences: Array<{ en?: string; cn?: string; text?: string }>
    level: Level
    frequency_rank?: number | null
    tags: string[]
  }
}

export interface UserWordListResponse {
  items: UserWordBrief[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

export function initUserWords(level: Level, token: string): Promise<InitUserWordsResponse> {
  return apiRequest<InitUserWordsResponse>(
    "/api/words/init",
    {
      method: "POST",
      body: JSON.stringify({ level }),
    },
    token,
  )
}

export function getMyWordStats(token: string, level?: Level): Promise<UserWordStatsResponse> {
  const query = level ? `?level=${level}` : ""
  return apiRequest<UserWordStatsResponse>(`/api/words/my/stats${query}`, {}, token)
}

export function getMyWords(
  token: string,
  params?: {
    status?: "unknown" | "learning" | "reviewing" | "mastered"
    level?: Level
    q?: string
    sort?: string
    page?: number
    page_size?: number
  },
): Promise<UserWordListResponse> {
  const qs = new URLSearchParams()
  if (params?.status) qs.set("status", params.status)
  if (params?.level) qs.set("level", params.level)
  if (params?.q) qs.set("q", params.q)
  if (params?.sort) qs.set("sort", params.sort)
  if (params?.page) qs.set("page", String(params.page))
  if (params?.page_size) qs.set("page_size", String(params.page_size))
  const suffix = qs.toString() ? `?${qs.toString()}` : ""
  return apiRequest<UserWordListResponse>(`/api/words/my${suffix}`, {}, token)
}

export function getMyWordDetail(wordId: string, token: string): Promise<UserWordDetailResponse> {
  return apiRequest<UserWordDetailResponse>(`/api/words/my/${wordId}`, {}, token)
}
