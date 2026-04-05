import { apiRequest } from "@/lib/api/client"
import type { Level } from "@/lib/api/users"

export interface ReviewSummaryResponse {
  total: number
  learning: number
  reviewing: number
  mastered: number
  due_today: number
  due_tomorrow: number
}

export interface FlashcardItem {
  word_id: string
  word: string
  pronunciation?: string | null
  meanings: Array<{ pos?: string; meaning_cn?: string; meaning_en?: string }>
  status: "unknown" | "learning" | "reviewing" | "mastered"
  familiarity: number
  next_review_date?: string | null
}

export interface FlashcardListResponse {
  items: FlashcardItem[]
  total: number
}

export interface FlashcardRateResponse {
  word_id: string
  status: "unknown" | "learning" | "reviewing" | "mastered"
  familiarity: number
  interval_days: number
  next_review_date?: string | null
}

export function getReviewSummary(token: string, level?: Level): Promise<ReviewSummaryResponse> {
  const query = level ? `?level=${level}` : ""
  return apiRequest<ReviewSummaryResponse>(`/api/review/summary${query}`, {}, token)
}

export function getFlashcards(
  token: string,
  params?: { level?: Level; limit?: number },
): Promise<FlashcardListResponse> {
  const qs = new URLSearchParams()
  if (params?.level) qs.set("level", params.level)
  if (params?.limit) qs.set("limit", String(params.limit))
  const suffix = qs.toString() ? `?${qs.toString()}` : ""
  return apiRequest<FlashcardListResponse>(`/api/review/flashcards${suffix}`, {}, token)
}

export function rateFlashcard(
  wordId: string,
  quality: number,
  token: string,
): Promise<FlashcardRateResponse> {
  return apiRequest<FlashcardRateResponse>(
    `/api/review/flashcards/${wordId}/rate`,
    {
      method: "POST",
      body: JSON.stringify({ quality }),
    },
    token,
  )
}
