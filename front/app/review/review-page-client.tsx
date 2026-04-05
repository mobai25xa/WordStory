"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { AppBottomNav } from "@/components/layout/app-bottom-nav"
import { ApiError, getAuthToken } from "@/lib/api/client"
import {
  getFlashcards,
  getReviewSummary,
  rateFlashcard,
  type FlashcardItem,
  type ReviewSummaryResponse,
} from "@/lib/api/review"

function getMeaningText(card: FlashcardItem): string {
  const firstMeaning = card.meanings[0]
  if (!firstMeaning) return "暂无释义"
  return firstMeaning.meaning_cn ?? firstMeaning.meaning_en ?? "暂无释义"
}

export default function ReviewPageClient() {
  const [summary, setSummary] = useState<ReviewSummaryResponse | null>(null)
  const [cards, setCards] = useState<FlashcardItem[]>([])
  const [initialTotal, setInitialTotal] = useState(0)
  const [reviewedCount, setReviewedCount] = useState(0)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [showMeaning, setShowMeaning] = useState(false)
  const [ratingPending, setRatingPending] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true

    async function loadReviewData() {
      setLoading(true)
      setError(null)
      setActionError(null)

      const token = getAuthToken()
      if (!token) {
        if (mounted) {
          setSummary(null)
          setCards([])
          setError("登录状态已失效，请重新登录后再进入复习。")
          setLoading(false)
        }
        return
      }

      try {
        const [summaryResponse, flashcardResponse] = await Promise.all([
          getReviewSummary(token),
          getFlashcards(token, { limit: 20 }),
        ])
        if (!mounted) return
        setSummary(summaryResponse)
        setCards(flashcardResponse.items)
        setInitialTotal(flashcardResponse.items.length)
        setReviewedCount(0)
        setCurrentIndex(0)
        setShowMeaning(false)
      } catch (err) {
        if (!mounted) return
        const message = err instanceof ApiError ? err.message : "加载复习数据失败，请稍后重试。"
        setSummary(null)
        setCards([])
        setError(message)
      } finally {
        if (mounted) setLoading(false)
      }
    }

    loadReviewData()
    return () => {
      mounted = false
    }
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-background font-sans flex items-center justify-center">
        <div className="text-sm text-muted-foreground">正在加载复习任务...</div>
      </div>
    )
  }

  const currentCard = cards[currentIndex] ?? null
  const progressValue = initialTotal === 0 ? 0 : Math.round((reviewedCount / initialTotal) * 100)

  async function handleRateCurrentCard(quality: number) {
    if (!currentCard) return

    const token = getAuthToken()
    if (!token) {
      setActionError("登录状态已失效，请重新登录后再提交复习评分。")
      return
    }

    setRatingPending(true)
    setActionError(null)
    try {
      const [, summaryResponse] = await Promise.all([
        rateFlashcard(currentCard.word_id, quality, token),
        getReviewSummary(token),
      ])

      const nextCards = cards.filter((item) => item.word_id !== currentCard.word_id)
      setSummary(summaryResponse)
      setCards(nextCards)
      setReviewedCount((value) => value + 1)
      setCurrentIndex(nextCards.length === 0 ? 0 : Math.min(currentIndex, nextCards.length - 1))
      setShowMeaning(false)
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "提交复习评分失败，请稍后重试。"
      setActionError(message)
    } finally {
      setRatingPending(false)
    }
  }

  return (
    <div className="min-h-screen bg-background font-sans flex flex-col">
      <header className="sticky top-0 z-30 bg-card/95 border-b border-border" style={{ backdropFilter: "blur(12px)" }}>
        <div className="max-w-2xl mx-auto px-5 h-14 flex items-center">
          <h1 className="text-base font-bold text-foreground">复习中心</h1>
        </div>
      </header>

      <main className="flex-1 max-w-2xl mx-auto w-full px-5 py-5 pb-24 space-y-5">
        {error && (
          <Card className="p-4 rounded-2xl border border-red-200 bg-red-50 text-sm text-red-600">
            {error}
          </Card>
        )}
        {actionError && (
          <Card className="p-4 rounded-2xl border border-red-200 bg-red-50 text-sm text-red-600">
            {actionError}
          </Card>
        )}

        {summary && (
          <div className="grid grid-cols-2 gap-3">
            <Card className="p-4 rounded-2xl border border-border shadow-sm">
              <p className="text-xs text-muted-foreground">今天到期</p>
              <p className="text-2xl font-bold text-foreground mt-1">{summary.due_today}</p>
            </Card>
            <Card className="p-4 rounded-2xl border border-border shadow-sm">
              <p className="text-xs text-muted-foreground">明天到期</p>
              <p className="text-2xl font-bold text-foreground mt-1">{summary.due_tomorrow}</p>
            </Card>
            <Card className="p-4 rounded-2xl border border-border shadow-sm">
              <p className="text-xs text-muted-foreground">学习中</p>
              <p className="text-2xl font-bold text-foreground mt-1">{summary.learning}</p>
            </Card>
            <Card className="p-4 rounded-2xl border border-border shadow-sm">
              <p className="text-xs text-muted-foreground">复习中</p>
              <p className="text-2xl font-bold text-foreground mt-1">{summary.reviewing}</p>
            </Card>
          </div>
        )}

        <Card className="p-5 rounded-2xl border border-border shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">闪卡复习</h2>
            <span className="text-xs text-muted-foreground">
              已完成 {reviewedCount}/{initialTotal}
            </span>
          </div>
          <Progress value={progressValue} className="h-2" />

          {!currentCard && (
            <div className="rounded-2xl border border-border p-6 text-center text-sm text-muted-foreground">
              今天没有到期的复习词，可以先去读一篇新故事。
            </div>
          )}

          {currentCard && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-border p-6 text-center space-y-2">
                <p className="text-3xl font-bold text-foreground">{currentCard.word}</p>
                <p className="text-sm text-muted-foreground">{currentCard.pronunciation ?? "/-/"}</p>
                <p className="text-xs text-muted-foreground">状态：{currentCard.status}</p>
              </div>

              {showMeaning && (
                <div className="rounded-2xl border border-border p-4 space-y-2">
                  <p className="text-sm font-semibold text-foreground">释义</p>
                  <p className="text-sm text-muted-foreground">{getMeaningText(currentCard)}</p>
                  <p className="text-xs text-muted-foreground">
                    熟悉度：{currentCard.familiarity}
                  </p>
                </div>
              )}

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => setCurrentIndex((value) => Math.max(0, value - 1))}
                  disabled={currentIndex === 0 || ratingPending}
                  className="flex-1 rounded-xl"
                >
                  上一张
                </Button>
                <Button
                  onClick={() => setShowMeaning((value) => !value)}
                  disabled={ratingPending}
                  className="flex-1 rounded-xl"
                >
                  {showMeaning ? "隐藏释义" : "查看释义"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setCurrentIndex((value) => Math.min(cards.length - 1, value + 1))}
                  disabled={currentIndex >= cards.length - 1 || ratingPending}
                  className="flex-1 rounded-xl"
                >
                  下一张
                </Button>
              </div>

              {showMeaning && (
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    variant="outline"
                    onClick={() => void handleRateCurrentCard(1)}
                    disabled={ratingPending}
                    className="rounded-xl"
                  >
                    忘了
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => void handleRateCurrentCard(3)}
                    disabled={ratingPending}
                    className="rounded-xl"
                  >
                    模糊
                  </Button>
                  <Button
                    onClick={() => void handleRateCurrentCard(4)}
                    disabled={ratingPending}
                    className="rounded-xl"
                  >
                    记得
                  </Button>
                  <Button
                    onClick={() => void handleRateCurrentCard(5)}
                    disabled={ratingPending}
                    className="rounded-xl"
                  >
                    很简单
                  </Button>
                </div>
              )}
            </div>
          )}
        </Card>
      </main>

      <AppBottomNav active="vocab" />
    </div>
  )
}
