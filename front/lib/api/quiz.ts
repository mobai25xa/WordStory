import { apiRequest } from "@/lib/api/client"

export interface QuizQuestion {
  word_id: string
  word: string
  question: string
  options: string[]
}

export interface QuizResponse {
  story_id: string
  items: QuizQuestion[]
  total: number
}

export interface QuizSubmitRequest {
  answers: Array<{
    word_id: string
    selected_answer: string
  }>
}

export interface QuizSubmitResultItem {
  word_id: string
  is_correct: boolean
  user_answer: string
  correct_answer: string
}

export interface QuizSubmitResponse {
  story_id: string
  total: number
  correct_count: number
  accuracy: number
  results: QuizSubmitResultItem[]
}

export function getQuiz(storyId: string, token: string): Promise<QuizResponse> {
  return apiRequest<QuizResponse>(`/api/quiz/${storyId}`, {}, token)
}

export function submitQuiz(
  storyId: string,
  payload: QuizSubmitRequest,
  token: string,
): Promise<QuizSubmitResponse> {
  return apiRequest<QuizSubmitResponse>(
    `/api/quiz/${storyId}/submit`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    token,
  )
}
