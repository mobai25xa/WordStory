import { apiRequest } from "@/lib/api/client"
import type { StoryLength } from "@/lib/api/users"

export interface StoryWordItem {
  word_id: string
  word: string
  pronunciation?: string | null
  meanings: Array<{ pos?: string; meaning_cn?: string; meaning_en?: string }>
  is_new: boolean
  current_familiarity: number
}

export interface StoryDetailResponse {
  id: string
  title: string
  content: string
  translation?: string | null
  series_id?: string | null
  chapter_number?: number | null
  level: string
  theme?: string | null
  style?: string | null
  word_count: number
  new_word_count: number
  review_word_count: number
  is_completed: boolean
  is_favorited: boolean
  created_at: string
  target_words: StoryWordItem[]
}

export interface StorySummary {
  id: string
  title: string
  level: string
  theme?: string | null
  is_completed: boolean
  is_favorited: boolean
  created_at: string
}

export interface StoryListResponse {
  items: StorySummary[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

export interface StoryGenerateRequest {
  theme?: string
  custom_prompt?: string
  story_length?: StoryLength
  new_word_count?: number
  include_review?: boolean
  include_translation?: boolean
  series_id?: string
  continue_from_story_id?: string
}

export interface StoryCompleteRequest {
  ratings: Array<{ word_id: string; quality: number }>
}

export interface StoryCompleteResponse {
  story_id: string
  is_completed: boolean
  completed_at?: string | null
  updated_word_count: number
}

export interface StoryFavoriteResponse {
  story_id: string
  is_favorited: boolean
}

export function generateStory(payload: StoryGenerateRequest, token: string): Promise<StoryDetailResponse> {
  return apiRequest<StoryDetailResponse>(
    "/api/stories/generate",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    token,
  )
}

export function getStoryDetail(storyId: string, token: string): Promise<StoryDetailResponse> {
  return apiRequest<StoryDetailResponse>(`/api/stories/${storyId}`, {}, token)
}

export function getStoryList(
  token: string,
  page = 1,
  pageSize = 10,
): Promise<StoryListResponse> {
  return apiRequest<StoryListResponse>(
    `/api/stories?page=${page}&page_size=${pageSize}`,
    {},
    token,
  )
}

export function completeStory(
  storyId: string,
  payload: StoryCompleteRequest,
  token: string,
): Promise<StoryCompleteResponse> {
  return apiRequest<StoryCompleteResponse>(
    `/api/stories/${storyId}/complete`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    token,
  )
}

export function toggleStoryFavorite(
  storyId: string,
  isFavorited: boolean,
  token: string,
): Promise<StoryFavoriteResponse> {
  return apiRequest<StoryFavoriteResponse>(
    `/api/stories/${storyId}/favorite`,
    {
      method: "PUT",
      body: JSON.stringify({ is_favorited: isFavorited }),
    },
    token,
  )
}
