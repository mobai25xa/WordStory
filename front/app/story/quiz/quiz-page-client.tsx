"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { ApiError, getAuthToken } from "@/lib/api/client"
import { getCurrentStoryId, setCurrentStoryId } from "@/lib/app-state"
import { getQuiz, submitQuiz, type QuizResponse, type QuizSubmitResponse } from "@/lib/api/quiz"

function resolveStoryId(searchStoryId: string | null): string | null {
  if (searchStoryId) {
    setCurrentStoryId(searchStoryId)
    return searchStoryId
  }
  return getCurrentStoryId()
}

function buildReadHref(storyId: string | null): string {
  return storyId ? `/story/read?storyId=${encodeURIComponent(storyId)}` : "/story/read"
}

export default function QuizPageClient() {
  const searchParams = useSearchParams()
  const searchStoryId = searchParams.get("storyId")
  const [storyId, setStoryId] = useState<string | null>(null)
  const [quiz, setQuiz] = useState<QuizResponse | null>(null)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({})
  const [result, setResult] = useState<QuizSubmitResponse | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true

    async function loadQuiz() {
      setLoading(true)
      setError(null)

      const resolvedStoryId = resolveStoryId(searchStoryId)
      setStoryId(resolvedStoryId)
      if (!resolvedStoryId) {
        if (mounted) {
          setQuiz(null)
          setError("未找到当前故事，请先完成阅读后再进入测验。")
          setLoading(false)
        }
        return
      }

      const token = getAuthToken()
      if (!token) {
        if (mounted) {
          setQuiz(null)
          setError("登录状态已失效，请重新登录后再开始测验。")
          setLoading(false)
        }
        return
      }

      try {
        const response = await getQuiz(resolvedStoryId, token)
        if (!mounted) return
        setQuiz(response)
        setCurrentIndex(0)
        setSelectedAnswers({})
        setResult(null)
        setSubmitError(null)
      } catch (err) {
        if (!mounted) return
        const message = err instanceof ApiError ? err.message : "加载测验失败，请稍后重试。"
        setQuiz(null)
        setError(message)
      } finally {
        if (mounted) setLoading(false)
      }
    }

    loadQuiz()
    return () => {
      mounted = false
    }
  }, [searchStoryId])

  if (loading) {
    return (
      <div className="min-h-screen bg-background font-sans flex items-center justify-center">
        <div className="text-sm text-muted-foreground">正在加载测验...</div>
      </div>
    )
  }

  if (error || !quiz || quiz.items.length === 0) {
    return (
      <div className="min-h-screen bg-background font-sans flex items-center justify-center px-5">
        <Card className="w-full max-w-lg p-6 rounded-2xl border border-border shadow-sm space-y-4">
          <div className="space-y-2">
            <h1 className="text-lg font-semibold text-foreground">暂时无法开始测验</h1>
            <p className="text-sm text-muted-foreground">
              {error ?? "当前故事还没有可用的测验题。"}
            </p>
          </div>
          <Link href={buildReadHref(storyId)}>
            <Button className="w-full rounded-xl">返回阅读页</Button>
          </Link>
        </Card>
      </div>
    )
  }

  const resolvedQuiz = quiz
  const currentQuestion = resolvedQuiz.items[currentIndex]
  const selectedAnswer = selectedAnswers[currentQuestion.word_id] ?? null
  const progressValue = Math.round(((currentIndex + 1) / resolvedQuiz.total) * 100)
  const answeredCount = Object.keys(selectedAnswers).length
  const isLastQuestion = currentIndex >= resolvedQuiz.total - 1

  async function handleSubmitQuiz() {
    if (!storyId) {
      setSubmitError("未找到当前故事，无法提交测验。")
      return
    }

    const token = getAuthToken()
    if (!token) {
      setSubmitError("登录状态已失效，请重新登录后再提交测验。")
      return
    }

    const answers = resolvedQuiz.items.flatMap((item) => {
      const selected = selectedAnswers[item.word_id]
      if (!selected) return []
      return [{ word_id: item.word_id, selected_answer: selected }]
    })

    if (answers.length !== resolvedQuiz.total) {
      setSubmitError("还有题目未作答，请先完成全部题目。")
      return
    }

    setSubmitting(true)
    setSubmitError(null)
    try {
      const response = await submitQuiz(storyId, { answers }, token)
      setResult(response)
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "提交测验失败，请稍后重试。"
      setSubmitError(message)
    } finally {
      setSubmitting(false)
    }
  }

  if (result) {
    return (
      <div className="min-h-screen bg-background font-sans">
        <header className="sticky top-0 z-40 bg-card/95 border-b border-border" style={{ backdropFilter: "blur(12px)" }}>
          <div className="max-w-2xl mx-auto px-5 h-14 flex items-center gap-3">
            <Link href={buildReadHref(storyId)}>
              <Button variant="ghost" size="icon" className="w-9 h-9 rounded-full">
                <ArrowLeft className="w-4 h-4" />
              </Button>
            </Link>
            <h1 className="text-sm font-semibold text-foreground">测验结果</h1>
          </div>
        </header>

        <main className="max-w-2xl mx-auto px-5 py-6 space-y-5">
          <Card className="p-6 rounded-2xl border border-border shadow-sm text-center space-y-3">
            <p className="text-sm text-muted-foreground">本次得分</p>
            <p className="text-4xl font-bold text-foreground">
              {result.correct_count}
              <span className="text-xl text-muted-foreground">/{result.total}</span>
            </p>
            <p className="text-sm font-medium text-primary">正确率 {result.accuracy}%</p>
          </Card>

          <Card className="p-5 rounded-2xl border border-border shadow-sm space-y-3">
            <h2 className="text-sm font-semibold text-foreground">对错明细</h2>
            {result.results.map((item) => {
              const word =
                resolvedQuiz.items.find((question) => question.word_id === item.word_id)?.word ??
                item.word_id
              return (
                <div
                  key={item.word_id}
                  className="rounded-xl border p-4 space-y-2"
                  style={
                    item.is_correct
                      ? { borderColor: "#86EFAC", backgroundColor: "#F0FDF4" }
                      : { borderColor: "#FCA5A5", backgroundColor: "#FEF2F2" }
                  }
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-foreground">{word}</p>
                    <span
                      className="text-xs font-medium"
                      style={{ color: item.is_correct ? "#15803D" : "#DC2626" }}
                    >
                      {item.is_correct ? "正确" : "错误"}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">你的答案：{item.user_answer}</p>
                  {!item.is_correct && (
                    <p className="text-sm text-foreground">正确答案：{item.correct_answer}</p>
                  )}
                </div>
              )
            })}
          </Card>

          <div className="flex gap-3">
            <Link href={buildReadHref(storyId)} className="flex-1">
              <Button variant="outline" className="w-full rounded-xl">
                返回阅读页
              </Button>
            </Link>
            <Link href="/review" className="flex-1">
              <Button className="w-full rounded-xl">去复习</Button>
            </Link>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background font-sans">
      <header className="sticky top-0 z-40 bg-card/95 border-b border-border" style={{ backdropFilter: "blur(12px)" }}>
        <div className="max-w-2xl mx-auto px-5 h-14 flex items-center gap-3">
          <Link href={buildReadHref(storyId)}>
            <Button variant="ghost" size="icon" className="w-9 h-9 rounded-full">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div className="flex-1">
            <div className="flex items-center justify-between mb-1.5">
              <h1 className="text-sm font-semibold text-foreground">阅读小测验</h1>
              <span className="text-xs text-muted-foreground">
                {currentIndex + 1}/{resolvedQuiz.total}
              </span>
            </div>
            <Progress value={progressValue} className="h-1.5" />
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-5 py-6 space-y-5">
        <Card className="p-5 rounded-2xl border border-border shadow-sm space-y-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">目标词：{currentQuestion.word}</p>
            <h2 className="text-lg font-semibold text-foreground leading-7">
              {currentQuestion.question}
            </h2>
          </div>
          <div className="space-y-2">
            {currentQuestion.options.map((option) => (
              <button
                key={`${currentQuestion.word_id}-${option}`}
                type="button"
                onClick={() =>
                  setSelectedAnswers((current) => ({
                    ...current,
                    [currentQuestion.word_id]: option,
                  }))
                }
                className="w-full rounded-xl border px-4 py-3 text-left text-sm transition-colors"
                style={
                  selectedAnswer === option
                    ? { borderColor: "#4F46E5", backgroundColor: "#EEF2FF", color: "#4338CA" }
                    : { borderColor: "#E5E7EB", backgroundColor: "#FFFFFF", color: "#111827" }
                }
              >
                {option}
              </button>
            ))}
          </div>
        </Card>

        {submitError && (
          <Card className="p-4 rounded-2xl border border-red-200 bg-red-50 text-sm text-red-600">
            {submitError}
          </Card>
        )}

        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={() => setCurrentIndex((value) => Math.max(0, value - 1))}
            disabled={currentIndex === 0}
            className="flex-1 rounded-xl"
          >
            上一题
          </Button>
          <Button
            onClick={() => {
              if (isLastQuestion) {
                void handleSubmitQuiz()
                return
              }
              setCurrentIndex((value) => Math.min(resolvedQuiz.total - 1, value + 1))
            }}
            disabled={!selectedAnswer || submitting}
            className="flex-1 rounded-xl"
          >
            {isLastQuestion ? (submitting ? "提交中..." : "提交测验") : "下一题"}
          </Button>
        </div>
        <p className="text-xs text-center text-muted-foreground">
          已完成 {answeredCount}/{resolvedQuiz.total} 题
        </p>
      </main>
    </div>
  )
}
