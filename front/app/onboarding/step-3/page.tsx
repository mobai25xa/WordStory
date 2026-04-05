"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Check, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { StepIndicator } from "@/components/onboarding/step-indicator"
import { completeOnboarding, updatePreferences } from "@/lib/api/users"
import { initUserWords } from "@/lib/api/words"
import { ApiError, getAuthToken } from "@/lib/api/client"
import { clearOnboardingState, getOnboardingState } from "@/lib/app-state"

const themes = [
  { id: "scifi", emoji: "🚀", label: "科幻" },
  { id: "mystery", emoji: "🔍", label: "悬疑推理" },
  { id: "romance", emoji: "💕", label: "爱情" },
  { id: "fantasy", emoji: "🏰", label: "奇幻冒险" },
  { id: "campus", emoji: "🏫", label: "校园生活" },
  { id: "sports", emoji: "⚽", label: "体育运动" },
  { id: "travel", emoji: "🌍", label: "环球旅行" },
  { id: "nature", emoji: "🐾", label: "动物自然" },
  { id: "news", emoji: "📰", label: "时事新闻" },
  { id: "business", emoji: "💼", label: "商业职场" },
  { id: "food", emoji: "🍳", label: "美食文化" },
  { id: "entertainment", emoji: "🎬", label: "影视娱乐" },
]

const storyStyles = [
  { id: "funny", label: "轻松幽默" },
  { id: "adventure", label: "冒险刺激" },
  { id: "warm", label: "温馨治愈" },
  { id: "serious", label: "严肃深刻" },
]

export default function OnboardingStep3Page() {
  const router = useRouter()
  const onboardingState = getOnboardingState()
  const [selectedThemes, setSelectedThemes] = useState<string[]>([])
  const [selectedStyle, setSelectedStyle] = useState<string>("adventure")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const toggleTheme = (id: string) => {
    setSelectedThemes((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    )
  }

  const canProceed = selectedThemes.length >= 3

  async function handleFinish() {
    if (!canProceed) return
    const token = getAuthToken()
    if (!token) {
      setError("登录状态已失效，请重新登录")
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      const preferredStyle = storyStyles.find((item) => item.id === selectedStyle)?.label ?? "冒险刺激"
      const level = onboardingState.recommendedLevel ?? onboardingState.level ?? "cet4"

      await updatePreferences(
        {
          current_level: level,
          preferred_themes: selectedThemes,
          preferred_style: preferredStyle,
        },
        token,
      )
      await initUserWords(level, token)
      await completeOnboarding(token)
      clearOnboardingState()
      router.push("/dashboard")
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "初始化学习计划失败，请重试"
      setError(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-background font-sans flex flex-col">
      {/* Top bar */}
      <header className="px-5 pt-6 pb-3">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-4">
            <StepIndicator currentStep={3} totalSteps={3} />
            <Link
              href="/onboarding/step-2"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              上一步
            </Link>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 px-5 pb-32 max-w-2xl mx-auto w-full">
        {/* Title */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground text-balance">
            选择你感兴趣的故事主题
          </h1>
          <p className="text-sm text-muted-foreground mt-1.5">
            至少选3个，可随时修改
          </p>
        </div>

        {/* Theme grid */}
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 mb-8">
          {themes.map((theme) => {
            const isSelected = selectedThemes.includes(theme.id)
            return (
              <button
                key={theme.id}
                onClick={() => toggleTheme(theme.id)}
                className="relative aspect-square rounded-2xl border-2 flex flex-col items-center justify-center gap-1.5 p-2 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                style={{
                  borderColor: isSelected ? "#4F46E5" : "#E5E7EB",
                  backgroundColor: isSelected ? "#4F46E5" : "#FFFFFF",
                  transform: isSelected ? "scale(1.02)" : "scale(1)",
                  boxShadow: isSelected
                    ? "0 4px 16px rgba(79,70,229,0.25)"
                    : "0 1px 3px rgba(0,0,0,0.05)",
                }}
              >
                {/* Check icon */}
                {isSelected && (
                  <div
                    className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: "rgba(255,255,255,0.9)" }}
                  >
                    <Check className="w-3 h-3 text-primary" strokeWidth={3} />
                  </div>
                )}

                {/* Emoji */}
                <span className="text-3xl sm:text-4xl">{theme.emoji}</span>

                {/* Label */}
                <span
                  className="text-xs sm:text-sm font-semibold text-center leading-tight"
                  style={{ color: isSelected ? "#FFFFFF" : "#374151" }}
                >
                  {theme.label}
                </span>
              </button>
            )
          })}
        </div>

        {/* Story style selection */}
        <div className="mb-6">
          <p className="text-sm font-semibold text-foreground mb-3">故事风格：</p>
          <div className="flex flex-wrap gap-2">
            {storyStyles.map((style) => {
              const isSelected = selectedStyle === style.id
              return (
                <button
                  key={style.id}
                  onClick={() => setSelectedStyle(style.id)}
                  className="px-4 py-2 rounded-full border-2 text-sm font-medium transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                  style={{
                    borderColor: isSelected ? "#4F46E5" : "#E5E7EB",
                    backgroundColor: isSelected ? "#EEF2FF" : "#FFFFFF",
                    color: isSelected ? "#4F46E5" : "#6B7280",
                  }}
                >
                  {style.label}
                </button>
              )
            })}
          </div>
        </div>

        {onboardingState.estimatedScore !== undefined && (
          <div
            className="rounded-xl border p-4"
            style={{ background: "linear-gradient(135deg, #EEF2FF, #F5F3FF)", borderColor: "#C7D2FE" }}
          >
            <p className="text-xs text-primary/70 font-medium">摸底结果</p>
            <p className="text-sm font-semibold text-primary mt-1">
              预估词汇量 {onboardingState.estimatedScore.toLocaleString()}，推荐等级 {onboardingState.recommendedLevel ?? onboardingState.level ?? "cet4"}
            </p>
          </div>
        )}
      </main>

      {/* Fixed bottom CTA */}
      <div
        className="fixed bottom-0 left-0 right-0 px-5 py-4 border-t"
        style={{
          backgroundColor: "rgba(249,250,251,0.95)",
          backdropFilter: "blur(8px)",
          borderColor: "#E5E7EB",
        }}
      >
        <div className="max-w-2xl mx-auto">
          {/* Selection count */}
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-muted-foreground">
              已选{" "}
              <span
                className="font-bold tabular-nums"
                style={{ color: canProceed ? "#4F46E5" : "#9CA3AF" }}
              >
                {selectedThemes.length}
              </span>
              /12
            </span>
            {!canProceed && (
              <span className="text-xs text-amber-600 font-medium">
                还需选择 {3 - selectedThemes.length} 个主题
              </span>
            )}
          </div>

          {/* CTA button */}
          <Button
            onClick={handleFinish}
            disabled={!canProceed || submitting}
            className="w-full h-12 rounded-xl text-base font-bold gap-2 transition-all duration-200 disabled:opacity-50"
            style={{
              background: canProceed
                ? "linear-gradient(135deg, #4F46E5, #7C3AED)"
                : "#D1D5DB",
              boxShadow: canProceed
                ? "0 4px 16px rgba(79,70,229,0.35)"
                : "none",
            }}
          >
            <Sparkles className="w-5 h-5" />
            {submitting ? "初始化中..." : "开始学习之旅"}
          </Button>
          {error && <p className="text-center text-xs text-red-500 mt-2">{error}</p>}
        </div>
      </div>
    </div>
  )
}
