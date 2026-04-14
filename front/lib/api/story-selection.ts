import { apiRequest } from "@/lib/api/client"

export interface StorySelectionWord {
  word_id: string
  word: string
  pronunciation?: string | null
  meanings: Array<{ pos?: string; meaning_cn?: string; meaning_en?: string }>
  is_new: boolean
  current_familiarity: number
}

export interface StorySelectionRequest {
  new_word_count: number
  include_review: boolean
  max_review_words?: number
  exclude_word_ids?: string[]
}

export interface StorySelectionResponse {
  target_words: StorySelectionWord[]
  new_words: StorySelectionWord[]
  review_words: StorySelectionWord[]
  due_review_total: number
}

export function getStorySelection(
  payload: StorySelectionRequest,
  token: string,
): Promise<StorySelectionResponse> {
  return apiRequest<StorySelectionResponse>(
    "/api/words/story-selection",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    token,
  )
}
