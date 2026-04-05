"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ChevronLeft, ChevronRight, Volume2, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { StepIndicator } from "@/components/onboarding/step-indicator"
import { submitVocabularyTest, getVocabularyTestWords, type VocabularyTestWord } from "@/lib/api/users"
import { ApiError, getAuthToken } from "@/lib/api/client"
import { updateOnboardingState } from "@/lib/app-state"

interface TestWord {
  id: string
  word: string
  phonetic: string
  meaning: string
  baseScore: number
}

type Answer = "know" | "vague" | "unknown"

const options: { value: Answer; label: string; icon: string; color: string; bg: string; border: string }[] = [
  {
    value: "know",
    label: "认识",
    icon: "✅",
    color: "#16A34A",
    bg: "#F0FDF4",
    border: "#86EFAC",
  },
  {
    value: "vague",
    label: "有点印象，但不确定",
    icon: "🤔",
    color: "#D97706",
    bg: "#FFFBEB",
    border: "#FCD34D",
  },
  {
    value: "unknown",
    label: "完全不认识",
    icon: "❌",
    color: "#DC2626",
    bg: "#FEF2F2",
    border: "#FCA5A5",
  },
]

// weight per answer type
const SCORE_MAP: Record<Answer, number> = { know: 1, vague: 0.4, unknown: 0 }

export default function OnboardingStep2Page() {
  const router = useRouter()
  const [words, setWords] = useState<TestWord[]>([])
  const [current, setCurrent] = useState(0)
  const [selected, setSelected] = useState<Answer | null>(null)
  const [answers, setAnswers] = useState<Record<string, Answer>>({})
  const [animating, setAnimating] = useState(false)
  const [displayScore, setDisplayScore] = useState(0)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true

    async function loadWords() {
      setError(null)
      setLoading(true)
      const token = getAuthToken()
      if (!token) {
        if (mounted) {
          setError("登录状态已失效，请重新登录")
          setLoading(false)
        }
        return
      }

      try {
        const response = await getVocabularyTestWords(token, 30)
        const mapped = response.items.map((item) => {
          const firstMeaning = item.meanings?.[0]
          const meaning =
            firstMeaning?.meaning_cn ?? firstMeaning?.meaning_en ?? "请根据语境判断含义"
          return {
            id: item.id,
            word: item.word,
            phonetic: item.pronunciation ?? "/-/",
            meaning,
            baseScore: 3200,
          } satisfies TestWord
        })

        if (!mounted) return
        setWords(mapped)
      } catch (err) {
        if (!mounted) return
        const message = err instanceof ApiError ? err.message : "获取摸底词汇失败，请重试"
        setError(message)
      } finally {
        if (mounted) setLoading(false)
      }
    }

    loadWords()
    return () => {
      mounted = false
    }
  }, [])

  const total = Math.max(words.length, 1)
  const wordData = words[current] ?? {
    id: "placeholder",
    word: "...",
    phonetic: "/-/",
    meaning: "加载中",
    baseScore: 3200,
  }
  const answered = current + 1

  // Calculate estimated vocab
  const estimatedScore = (() => {
    const entries = Object.entries(answers)
    if (entries.length === 0) return 0
    const avg = entries.reduce((sum, [, ans]) => sum + SCORE_MAP[ans], 0) / entries.length
    const baseWord = words[current] ?? wordData
    return Math.round(avg * baseWord.baseScore * (1 + (entries.length / total) * 0.3))
  })()

  useEffect(() => {
    if (estimatedScore === 0) return
    const diff = estimatedScore - displayScore
    const step = Math.ceil(Math.abs(diff) / 12)
    if (diff === 0) return
    const timer = setTimeout(() => {
      setDisplayScore((prev) => (diff > 0 ? Math.min(prev + step, estimatedScore) : Math.max(prev - step, estimatedScore)))
    }, 30)
    return () => clearTimeout(timer)
  }, [estimatedScore, displayScore])

  function handleAnswer(ans: Answer) {
    setSelected(ans)
    if (!wordData?.id) return
    setAnswers((prev) => ({ ...prev, [wordData.id]: ans }))
  }

  function handleNext() {
    if (current >= total - 1) return
    setAnimating(true)
    setTimeout(() => {
      setCurrent((c) => c + 1)
      const nextWordId = words[current + 1]?.id
      setSelected(nextWordId ? answers[nextWordId] ?? null : null)
      setAnimating(false)
    }, 180)
  }

  function handlePrev() {
    if (current === 0) return
    setAnimating(true)
    setTimeout(() => {
      setCurrent((c) => c - 1)
      const prevWordId = words[current - 1]?.id
      setSelected(prevWordId ? answers[prevWordId] ?? null : null)
      setAnimating(false)
    }, 180)
  }

  async function handleFinish() {
    const token = getAuthToken()
    if (!token) {
      setError("登录状态已失效，请重新登录")
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const payload = {
        answers: Object.entries(answers).map(([word_id, answer]) => ({ word_id, answer })),
      }
      const result = await submitVocabularyTest(payload, token)
      updateOnboardingState({
        estimatedScore: result.estimated_score,
        recommendedLevel: result.recommended_level,
      })
      router.push("/onboarding/step-3")
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "提交摸底测试失败，请重试"
      setError(message)
    } finally {
      setSubmitting(false)
    }
  }

  const progressPct = (answered / total) * 100

  if (loading) {
    return (
      <div className="min-h-screen bg-background font-sans flex items-center justify-center">
        <div className="text-sm text-muted-foreground">正在加载摸底词汇...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background font-sans flex flex-col">
      {/* Top bar */}
      <header className="px-5 pt-safe-top pt-6 pb-3">
        <div className="max-w-lg mx-auto">
          <div className="flex items-center justify-between mb-4">
            <StepIndicator currentStep={2} totalSteps={3} />
            <Link
              href="/onboarding/step-1"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              上一步
            </Link>
          </div>

          {/* Progress bar + count */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${progressPct}%`,
                  background: "linear-gradient(90deg, #4F46E5, #7C3AED)",
                }}
              />
            </div>
            <span className="text-xs font-semibold text-muted-foreground shrink-0">
              {answered} / {total}
            </span>
          </div>
        </div>
      </header>

      {/* Main card */}
      <main className="flex-1 px-5 pb-4 max-w-lg mx-auto w-full flex flex-col gap-5 mt-4">
        {/* Word card */}
        <div
          className="rounded-2xl border border-border bg-card shadow-md p-6 transition-all duration-180"
          style={{
            opacity: animating ? 0 : 1,
            transform: animating ? "translateY(8px) scale(0.98)" : "translateY(0) scale(1)",
            boxShadow: "0 4px 24px rgba(79,70,229,0.10), 0 1px 4px rgba(0,0,0,0.06)",
          }}
        >
          {/* Word number */}
          <div className="flex items-center justify-between mb-4">
            <span
              className="text-xs font-bold px-2.5 py-1 rounded-full"
              style={{ background: "#EEF2FF", color: "#4F46E5" }}
            >
              第 {answered} 题
            </span>
            <button className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-muted transition-colors text-muted-foreground">
              <Volume2 className="w-4 h-4" />
            </button>
          </div>

          {/* Word */}
          <div className="text-center mb-6">
            <h2 className="text-4xl font-bold text-foreground tracking-tight">{wordData.word}</h2>
            <p className="text-sm text-muted-foreground mt-2 font-mono">{wordData.phonetic}</p>
          </div>

          {/* Question */}
          <p className="text-center text-sm font-semibold text-foreground mb-4">你认识这个单词吗？</p>

          {/* Options */}
          <div className="space-y-2.5">
            {options.map((opt) => {
              const isSelected = selected === opt.value
              return (
                <button
                  key={opt.value}
                  onClick={() => handleAnswer(opt.value)}
                  className="w-full text-left rounded-xl border-2 px-4 py-3 flex items-start gap-3 transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                  style={{
                    borderColor: isSelected ? opt.border : "#E5E7EB",
                    backgroundColor: isSelected ? opt.bg : "#FFFFFF",
                    transform: isSelected ? "scale(1.01)" : "scale(1)",
                  }}
                >
                  <span className="text-base mt-0.5 shrink-0">{opt.icon}</span>
                  <div className="flex-1">
                    <span className="text-sm font-semibold" style={{ color: isSelected ? opt.color : "#374151" }}>
                      {opt.label}
                    </span>
                    {opt.value === "know" && (
                      <p className="text-xs mt-0.5" style={{ color: isSelected ? opt.color : "#9CA3AF" }}>
                        意思是：{wordData.meaning}
                      </p>
                    )}
                  </div>
                  {isSelected && (
                    <div
                      className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                      style={{ backgroundColor: opt.color }}
                    >
                      <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* Estimated vocab */}
        {Object.keys(answers).length > 0 && (
          <div
            className="rounded-xl border p-4 flex items-center gap-4"
            style={{ background: "linear-gradient(135deg, #EEF2FF, #F5F3FF)", borderColor: "#C7D2FE" }}
          >
            <div className="flex-1">
              <p className="text-xs text-primary/70 font-medium">预估词汇量</p>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-2xl font-bold text-primary tabular-nums">
                  {displayScore.toLocaleString()}
                </span>
                <span className="text-sm text-primary/60 font-medium">词</span>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground">已测试</p>
              <p className="text-lg font-bold text-foreground tabular-nums">{Object.keys(answers).length}</p>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            onClick={handlePrev}
            disabled={current === 0}
            className="flex-1 h-11 rounded-xl text-sm font-medium gap-1.5 disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" />
            上一个
          </Button>
          <Button
            onClick={handleNext}
            disabled={!selected || current >= total - 1}
            className="flex-1 h-11 rounded-xl text-sm font-semibold gap-1.5 disabled:opacity-40 shadow-sm shadow-primary/20"
            style={{ background: selected ? "linear-gradient(135deg, #4F46E5, #6D28D9)" : undefined }}
          >
            下一个
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>

        {/* Skip link */}
        <div className="text-center">
          <Link
            href="/onboarding/step-3"
            className="text-xs text-muted-foreground hover:text-foreground transition-colors underline underline-offset-2"
          >
            跳过测试，从零开始
          </Link>
        </div>

        {/* Finish early CTA if enough answers */}
        {Object.keys(answers).length >= 5 && words.length > 0 && (
          <Button
            onClick={handleFinish}
            disabled={submitting}
            className="w-full h-11 rounded-xl text-sm font-semibold gap-2 shadow-md shadow-primary/20"
            style={{ background: "linear-gradient(135deg, #4F46E5, #6D28D9)" }}
          >
            {submitting ? "提交中..." : "完成测试，查看结果"}
            <ArrowRight className="w-4 h-4" />
          </Button>
        )}
        {error && <p className="text-sm text-red-500 text-center">{error}</p>}
      </main>
    </div>
  )
}
