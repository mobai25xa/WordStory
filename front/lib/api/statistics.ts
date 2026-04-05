import { apiRequest } from "@/lib/api/client"

export interface StatisticsOverviewResponse {
  total_words: number
  mastered_words: number
  reviewing_words: number
  learning_words: number
  due_today: number
  streak_days: number
}

export interface HeatmapItem {
  date: string
  value: number
}

export interface HeatmapResponse {
  items: HeatmapItem[]
}

export interface WordGrowthItem {
  week: string
  mastered_delta: number
}

export interface WordGrowthResponse {
  items: WordGrowthItem[]
}

export interface LevelProgressItem {
  level: string
  total: number
  mastered: number
}

export interface LevelProgressResponse {
  items: LevelProgressItem[]
}

export interface MemoryAnalysisResponse {
  total_reviewed: number
  average_accuracy: number
  wrong_count: number
}

export function getStatisticsOverview(token: string): Promise<StatisticsOverviewResponse> {
  return apiRequest<StatisticsOverviewResponse>("/api/statistics/overview", {}, token)
}

export function getHeatmap(token: string, months = 3): Promise<HeatmapResponse> {
  return apiRequest<HeatmapResponse>(`/api/statistics/heatmap?months=${months}`, {}, token)
}

export function getWordGrowth(token: string, weeks = 8): Promise<WordGrowthResponse> {
  return apiRequest<WordGrowthResponse>(`/api/statistics/word-growth?weeks=${weeks}`, {}, token)
}

export function getLevelProgress(token: string): Promise<LevelProgressResponse> {
  return apiRequest<LevelProgressResponse>("/api/statistics/level-progress", {}, token)
}

export function getMemoryAnalysis(token: string): Promise<MemoryAnalysisResponse> {
  return apiRequest<MemoryAnalysisResponse>("/api/statistics/memory-analysis", {}, token)
}
