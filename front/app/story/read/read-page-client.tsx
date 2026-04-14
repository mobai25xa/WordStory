"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowLeft, Languages, Sparkles, Star, X } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { ApiError, getAuthToken } from "@/lib/api/client"
import { getCurrentStoryId, setCurrentStoryId } from "@/lib/app-state"
import {
  completeStory,
  getStoryDetail,
  toggleStoryFavorite,
  type StoryDetailResponse,
  type StoryWordItem,
} from "@/lib/api/stories"

function getResolvedStoryId(searchStoryId: string | null): string | null {
  if (searchStoryId) {
    setCurrentStoryId(searchStoryId)
    return searchStoryId
  }
  return getCurrentStoryId()
}

type StorySegment =
  | { type: "text"; content: string }
  | { type: "word"; content: string; word: StoryWordItem }

type WordRating = "unknown" | "fuzzy" | "known"

const WORD_RATING_META: Record<
  WordRating,
  { label: string; color: string; bg: string; border: string }
> = {
  unknown: {
    label: "不认识",
    color: "#DC2626",
    bg: "#FEF2F2",
    border: "#FCA5A5",
  },
  fuzzy: {
    label: "有点印象",
    color: "#D97706",
    bg: "#FFFBEB",
    border: "#FCD34D",
  },
  known: {
    label: "认识",
    color: "#16A34A",
    bg: "#F0FDF4",
    border: "#86EFAC",
  },
}

const WORD_RATING_QUALITY: Record<WordRating, number> = {
  unknown: 1,
  fuzzy: 3,
  known: 5,
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function buildStorySegments(content: string, targetWords: StoryWordItem[]): StorySegment[] {
  if (targetWords.length === 0) {
    return [{ type: "text", content }]
  }

  const orderedWords = [...targetWords].sort((left, right) => right.word.length - left.word.length)
  const wordMap = new Map(orderedWords.map((item) => [item.word.toLowerCase(), item]))
  const pattern = orderedWords.map((item) => escapeRegExp(item.word)).join("|")
  const regex = new RegExp(`\\b(${pattern})\\b`, "gi")

  const segments: StorySegment[] = []
  let lastIndex = 0

  for (const match of content.matchAll(regex)) {
    const matchedText = match[0]
    const startIndex = match.index ?? 0
    if (startIndex > lastIndex) {
      segments.push({ type: "text", content: content.slice(lastIndex, startIndex) })
    }

    const word = wordMap.get(matchedText.toLowerCase())
    if (word) {
      segments.push({ type: "word", content: matchedText, word })
    } else {
      segments.push({ type: "text", content: matchedText })
    }

    lastIndex = startIndex + matchedText.length
  }

  if (lastIndex < content.length) {
    segments.push({ type: "text", content: content.slice(lastIndex) })
  }

  return segments
}

function getMeaningText(word: StoryWordItem): string {
  const firstMeaning = word.meanings[0]
  if (!firstMeaning) return "暂无释义"
  return firstMeaning.meaning_cn ?? firstMeaning.meaning_en ?? "暂无释义"
}

function getWordTone(word: StoryWordItem, rating?: WordRating) {
  if (rating) {
    return {
      backgroundColor: WORD_RATING_META[rating].bg,
      color: WORD_RATING_META[rating].color,
      borderColor: WORD_RATING_META[rating].border,
    }
  }

  if (word.is_new) {
    return {
      backgroundColor: "#FFFBEB",
      color: "#92400E",
      borderColor: "#FDE68A",
    }
  }

  return {
    backgroundColor: "#EEF2FF",
    color: "#4338CA",
    borderColor: "#C7D2FE",
  }
}

export default function ReadPageClient() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const searchStoryId = searchParams.get("storyId")
  const [story, setStory] = useState<StoryDetailResponse | null>(null)
  const [activeWordId, setActiveWordId] = useState<string | null>(null)
  const [ratings, setRatings] = useState<Record<string, WordRating>>({})
  const [showTranslation, setShowTranslation] = useState(false)
  const [favoritePending, setFavoritePending] = useState(false)
  const [completing, setCompleting] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true

    async function loadStory() {
      setLoading(true)
      setError(null)
      setActionError(null)

      const storyId = getResolvedStoryId(searchStoryId)
      if (!storyId) {
        if (mounted) {
          setStory(null)
          setError("未找到当前故事，请先从创建页或仪表盘进入阅读。")
          setLoading(false)
        }
        return
      }

      const token = getAuthToken()
      if (!token) {
        if (mounted) {
          setStory(null)
          setError("登录状态已失效，请重新登录后再阅读故事。")
          setLoading(false)
        }
        return
      }

      try {
        const response = await getStoryDetail(storyId, token)
        if (!mounted) return
        setStory(response)
        setActiveWordId(null)
        setRatings({})
        setShowTranslation(false)
      } catch (err) {
        if (!mounted) return
        const message = err instanceof ApiError ? err.message : "加载故事详情失败，请稍后重试。"
        setStory(null)
        setError(message)
      } finally {
        if (mounted) setLoading(false)
      }
    }

    loadStory()
    return () => {
      mounted = false
    }
  }, [searchStoryId])

  if (loading) {
    return (
      <div className="min-h-screen bg-background font-sans flex items-center justify-center">
        <div className="text-sm text-muted-foreground">正在加载故事...</div>
      </div>
    )
  }

  if (error || !story) {
    return (
      <div className="min-h-screen bg-background font-sans flex items-center justify-center px-5">
        <Card className="w-full max-w-lg p-6 rounded-2xl border border-border shadow-sm space-y-4">
          <div className="space-y-2">
            <h1 className="text-lg font-semibold text-foreground">暂时无法打开故事</h1>
            <p className="text-sm text-muted-foreground">{error ?? "故事不存在或已失效。"}</p>
          </div>
          <div className="flex gap-3">
            <Link href="/dashboard" className="flex-1">
              <Button variant="outline" className="w-full rounded-xl">
                返回首页
              </Button>
            </Link>
            <Link href="/story/create" className="flex-1">
              <Button className="w-full rounded-xl">去创建故事</Button>
            </Link>
          </div>
        </Card>
      </div>
    )
  }

  const resolvedStory = story
  const storySegments = buildStorySegments(resolvedStory.content, resolvedStory.target_words)
  const activeWord = resolvedStory.target_words.find((item) => item.word_id === activeWordId) ?? null
  const activeRating = activeWord ? ratings[activeWord.word_id] : undefined
  const ratedCount = Object.keys(ratings).length
  const totalWords = resolvedStory.target_words.length
  const progressValue = totalWords === 0 ? 0 : Math.round((ratedCount / totalWords) * 100)
  const allRated = totalWords > 0 && ratedCount === totalWords
  const hasTranslation = Boolean(resolvedStory.translation?.trim())

  function getQuizHref(storyId: string): string {
    return `/story/quiz?storyId=${encodeURIComponent(storyId)}`
  }

  function getContinueHref(storyId: string): string {
    return `/story/continue?storyId=${encodeURIComponent(storyId)}`
  }

  async function handleFavoriteToggle() {
    const token = getAuthToken()
    if (!token) {
      setActionError("登录状态已失效，请重新登录后再收藏故事。")
      return
    }

    setActionError(null)
    setFavoritePending(true)
    try {
      const response = await toggleStoryFavorite(
        resolvedStory.id,
        !resolvedStory.is_favorited,
        token,
      )
      setStory((current) => (current ? { ...current, is_favorited: response.is_favorited } : current))
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "切换收藏状态失败，请稍后重试。"
      setActionError(message)
    } finally {
      setFavoritePending(false)
    }
  }

  async function handleCompleteReading() {
    if (resolvedStory.is_completed) {
      router.push(getQuizHref(resolvedStory.id))
      return
    }

    if (!allRated) {
      setActionError("请先完成所有目标词评分，再进入测验。")
      return
    }

    const token = getAuthToken()
    if (!token) {
      setActionError("登录状态已失效，请重新登录后再提交阅读结果。")
      return
    }

    const payload = resolvedStory.target_words.flatMap((item) => {
      const rating = ratings[item.word_id]
      if (!rating) return []
      return [{ word_id: item.word_id, quality: WORD_RATING_QUALITY[rating] }]
    })

    setCompleting(true)
    setActionError(null)
    try {
      await completeStory(resolvedStory.id, { ratings: payload }, token)
      setStory((current) => (current ? { ...current, is_completed: true } : current))
      router.push(getQuizHref(resolvedStory.id))
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "完成阅读失败，请稍后重试。"
      setActionError(message)
    } finally {
      setCompleting(false)
    }
  }

  function handleRateWord(rating: WordRating) {
    if (!activeWord) {
      return
    }

    setRatings((current) => ({
      ...current,
      [activeWord.word_id]: rating,
    }))
    setActiveWordId(null)
  }

  return (
    <div className="min-h-screen bg-background font-sans">
      <header className="sticky top-0 z-40 bg-card/95 border-b border-border" style={{ backdropFilter: "blur(12px)" }}>
        <div className="max-w-3xl mx-auto px-5 h-14 flex items-center gap-3">
          <Link href="/dashboard">
            <Button variant="ghost" size="icon" className="w-9 h-9 rounded-full">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div className="min-w-0">
            <h1 className="text-sm font-semibold text-foreground truncate">{resolvedStory.title}</h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              {resolvedStory.level.toUpperCase()} · {resolvedStory.word_count} 词
            </p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {resolvedStory.is_completed && <Badge variant="secondary">已完成</Badge>}
            <button
              type="button"
              onClick={handleFavoriteToggle}
              disabled={favoritePending}
              className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-muted transition-colors disabled:opacity-60"
            >
              <Star
                className="w-4 h-4"
                style={{ color: resolvedStory.is_favorited ? "#F59E0B" : "#9CA3AF" }}
                fill={resolvedStory.is_favorited ? "#F59E0B" : "none"}
                strokeWidth={2}
              />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-5 py-6 pb-32 space-y-6">
        <Card className="p-5 rounded-2xl border border-border shadow-sm">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <Badge variant="secondary">新词 {resolvedStory.new_word_count}</Badge>
            <Badge variant="secondary">复习 {resolvedStory.review_word_count}</Badge>
            {resolvedStory.chapter_number ? <Badge variant="secondary">第 {resolvedStory.chapter_number} 章</Badge> : null}
            {resolvedStory.theme && <Badge variant="secondary">{resolvedStory.theme}</Badge>}
          </div>
          <article className="text-base leading-8 text-foreground whitespace-pre-wrap">
            {storySegments.map((segment, index) => {
              if (segment.type === "text") {
                return <span key={`text-${index}`}>{segment.content}</span>
              }

              const rating = ratings[segment.word.word_id]
              const tone = getWordTone(segment.word, rating)
              const isActive = activeWordId === segment.word.word_id
              return (
                <button
                  key={`word-${segment.word.word_id}-${index}`}
                  type="button"
                  onClick={() => setActiveWordId(segment.word.word_id)}
                  className="inline cursor-pointer rounded px-1 font-medium underline decoration-dotted underline-offset-4 transition-all"
                  style={{
                    backgroundColor: tone.backgroundColor,
                    color: tone.color,
                    textDecorationColor: tone.color,
                    boxShadow: isActive ? `0 0 0 2px ${tone.borderColor}` : undefined,
                  }}
                >
                  {segment.content}
                </button>
              )
            })}
          </article>
        </Card>

        <Card className="p-5 rounded-2xl border border-border shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-foreground">中文译文</h2>
              <p className="text-xs text-muted-foreground mt-1">
                {hasTranslation ? "可展开查看整篇译文" : "当前故事暂无译文"}
              </p>
            </div>
            {hasTranslation ? (
              <Button variant="outline" className="rounded-xl" onClick={() => setShowTranslation((value) => !value)}>
                <Languages className="w-4 h-4 mr-2" />
                {showTranslation ? "收起译文" : "查看译文"}
              </Button>
            ) : null}
          </div>
          {showTranslation && hasTranslation ? (
            <article className="mt-4 whitespace-pre-wrap text-sm leading-7 text-foreground">
              {resolvedStory.translation}
            </article>
          ) : null}
        </Card>

        <Card className="p-5 rounded-2xl border border-border shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-foreground">继续连载</h2>
              <p className="text-xs text-muted-foreground mt-1">
                {resolvedStory.chapter_number
                  ? `当前是第 ${resolvedStory.chapter_number} 章，可以继续生成下一章。`
                  : "当前故事可以作为系列起点，继续生成下一章。"}
              </p>
            </div>
            <Link href={getContinueHref(resolvedStory.id)}>
              <Button variant="outline" className="rounded-xl w-full sm:w-auto">
                <Sparkles className="w-4 h-4 mr-2" />
                续写下一章
              </Button>
            </Link>
          </div>
        </Card>

        <Card className="p-5 rounded-2xl border border-border shadow-sm">
          <div className="flex items-center justify-between mb-3 gap-3">
            <h2 className="text-sm font-semibold text-foreground">本篇目标词</h2>
            <span className="text-xs text-muted-foreground">
              已评分 {ratedCount}/{totalWords}
            </span>
          </div>
          <div className="h-2 rounded-full bg-muted overflow-hidden mb-4">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${progressValue}%`,
                background: "linear-gradient(90deg, #4F46E5, #7C3AED)",
              }}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {resolvedStory.target_words.map((item) => {
              const rating = ratings[item.word_id]
              const tone = getWordTone(item, rating)
              const isActive = activeWordId === item.word_id
              return (
                <button
                  key={item.word_id}
                  type="button"
                  onClick={() => setActiveWordId(item.word_id)}
                  className="px-3 py-1 rounded-full text-xs font-medium transition-colors"
                  style={{
                    backgroundColor: tone.backgroundColor,
                    color: tone.color,
                    border: `1px solid ${isActive ? tone.color : tone.borderColor}`,
                    boxShadow: isActive ? `0 0 0 2px ${tone.borderColor}` : undefined,
                  }}
                >
                  {item.word}
                </button>
              )
            })}
          </div>
        </Card>

        {actionError && (
          <Card className="p-4 rounded-2xl border border-red-200 bg-red-50 text-sm text-red-600">
            {actionError}
          </Card>
        )}
      </main>

      {activeWord && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40"
            style={{ backdropFilter: "blur(2px)" }}
            onClick={() => setActiveWordId(null)}
          />

          <div
            className="fixed right-0 bottom-0 left-0 z-50 rounded-t-3xl bg-card shadow-2xl"
            style={{ maxHeight: "82vh", overflowY: "auto", animation: "slideUp 0.22s cubic-bezier(0.32,0.72,0,1)" }}
          >
            <div className="flex justify-center pt-3 pb-1">
              <div className="h-1 w-10 rounded-full bg-border" />
            </div>

            <div className="mx-auto max-w-3xl px-5 pb-6">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-3xl font-bold text-foreground">{activeWord.word}</h2>
                    <Badge
                      className="rounded-full"
                      style={{
                        backgroundColor: getWordTone(activeWord, activeRating).backgroundColor,
                        color: getWordTone(activeWord, activeRating).color,
                        border: `1px solid ${getWordTone(activeWord, activeRating).borderColor}`,
                      }}
                    >
                      {activeWord.is_new ? "新词" : "复习词"}
                    </Badge>
                  </div>
                  <div className="mt-2 space-y-1 text-sm text-muted-foreground">
                    <p>发音：{activeWord.pronunciation ?? "/-/"}</p>
                    <p>当前熟悉度：{activeWord.current_familiarity}</p>
                    <p>
                      当前评分：
                      <span
                        className="ml-1 font-medium"
                        style={{
                          color: activeRating ? WORD_RATING_META[activeRating].color : undefined,
                        }}
                      >
                        {activeRating ? WORD_RATING_META[activeRating].label : "未评分"}
                      </span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveWordId(null)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted transition-colors hover:bg-border"
                >
                  <X className="h-4 w-4 text-muted-foreground" />
                </button>
              </div>

              <div className="space-y-2">
                {activeWord.meanings.length > 0 ? (
                  activeWord.meanings.map((meaning, index) => (
                    <div key={`${activeWord.word_id}-meaning-${index}`} className="rounded-2xl border border-border p-4">
                      <p className="mb-1 text-xs text-muted-foreground">{meaning.pos ?? "词义"}</p>
                      <p className="text-sm text-foreground">
                        {meaning.meaning_cn ?? meaning.meaning_en ?? getMeaningText(activeWord)}
                      </p>
                    </div>
                  ))
                ) : (
                  <div className="rounded-2xl border border-border p-4 text-sm text-muted-foreground">
                    暂无更多释义信息。
                  </div>
                )}
              </div>

              <div className="mt-5 space-y-2">
                <p className="text-sm font-medium text-foreground">这个词你现在掌握得怎么样？</p>
                <div className="grid grid-cols-3 gap-2">
                  {(["unknown", "fuzzy", "known"] as WordRating[]).map((rating) => (
                    <button
                      key={`${activeWord.word_id}-${rating}`}
                      type="button"
                      onClick={() => handleRateWord(rating)}
                      className="rounded-2xl border px-3 py-3 text-sm font-medium transition-colors"
                      style={{
                        backgroundColor: WORD_RATING_META[rating].bg,
                        color: WORD_RATING_META[rating].color,
                        borderColor:
                          activeRating === rating
                            ? WORD_RATING_META[rating].color
                            : WORD_RATING_META[rating].border,
                      }}
                    >
                      {WORD_RATING_META[rating].label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      <div
        className="fixed bottom-0 left-0 right-0 border-t border-border bg-card/95"
        style={{ backdropFilter: "blur(12px)" }}
      >
        <div className="max-w-3xl mx-auto px-5 py-4">
          <Button
            onClick={handleCompleteReading}
            disabled={completing || (!resolvedStory.is_completed && !allRated)}
            className="w-full h-11 rounded-xl text-sm font-semibold"
          >
            {resolvedStory.is_completed
              ? "前往测验"
              : completing
              ? "提交阅读结果中..."
              : "完成阅读，开始测验"}
          </Button>
          {!resolvedStory.is_completed && (
            <p className="text-xs text-muted-foreground text-center mt-2">
              需要先完成全部 {totalWords} 个目标词评分
            </p>
          )}
        </div>
      </div>

      <style>{`
        @keyframes slideUp {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
      `}</style>
    </div>
  )
}
