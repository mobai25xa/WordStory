import type { Level } from "@/lib/api/users"

const onboardingStateKey = "wordstory_onboarding_state"
const currentStoryIdKey = "wordstory_current_story_id"

export interface OnboardingState {
  level?: Level
  estimatedScore?: number
  recommendedLevel?: Level
  selectedThemes?: string[]
  selectedStyle?: string
}

function readJson<T>(key: string): T | null {
  if (typeof window === "undefined") return null
  const raw = window.localStorage.getItem(key)
  if (!raw) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

function writeJson<T>(key: string, value: T): void {
  if (typeof window === "undefined") return
  window.localStorage.setItem(key, JSON.stringify(value))
}

export function getOnboardingState(): OnboardingState {
  return readJson<OnboardingState>(onboardingStateKey) ?? {}
}

export function updateOnboardingState(patch: Partial<OnboardingState>): OnboardingState {
  const next = { ...getOnboardingState(), ...patch }
  writeJson(onboardingStateKey, next)
  return next
}

export function clearOnboardingState(): void {
  if (typeof window === "undefined") return
  window.localStorage.removeItem(onboardingStateKey)
}

export function getCurrentStoryId(): string | null {
  if (typeof window === "undefined") return null
  return window.localStorage.getItem(currentStoryIdKey)
}

export function setCurrentStoryId(storyId: string): void {
  if (typeof window === "undefined") return
  window.localStorage.setItem(currentStoryIdKey, storyId)
}

export function clearCurrentStoryId(): void {
  if (typeof window === "undefined") return
  window.localStorage.removeItem(currentStoryIdKey)
}
