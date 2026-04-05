"use client"

import { useDeferredValue, useEffect, useMemo, useState } from "react"
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  LayoutGrid,
  LayoutList,
  Loader2,
  Search,
  Volume2,
} from "lucide-react"
import { AppBottomNav } from "@/components/layout/app-bottom-nav"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import { ApiError, getAuthToken } from "@/lib/api/client"
import {
  getMyWordDetail,
  getMyWords,
  getMyWordStats,
  type UserWordBrief,
  type UserWordDetailResponse,
  type UserWordStatsResponse,
} from "@/lib/api/words"
import { getMe, type Level } from "@/lib/api/users"
import { cn } from "@/lib/utils"

type UserWordStatus = UserWordBrief["status"]
type SortKey = "recent" | "familiarity" | "word" | "next_review"

const LEVEL_OPTIONS: Array<{ value: Level; label: string }> = [
  { value: "zhongkao", label: "中考" },
  { value: "gaokao", label: "高考" },
  { value: "cet4", label: "四级" },
  { value: "cet6", label: "六级" },
  { value: "kaoyan", label: "考研" },
]

const SORT_OPTIONS: Array<{ key: SortKey; label: string }> = [
  { key: "recent", label: "按时间" },
  { key: "familiarity", label: "按熟练度" },
  { key: "word", label: "按字母" },
  { key: "next_review", label: "按遗忘紧急度" },
]

function statusConfig(status: UserWordStatus) {
  switch (status) {
    case "mastered":
      return { dot: "#16A34A", label: "已掌握", bg: "#F0FDF4", text: "#166534" }
    case "learning":
      return { dot: "#D97706", label: "学习中", bg: "#FFFBEB", text: "#92400E" }
    case "reviewing":
      return { dot: "#2563EB", label: "待复习", bg: "#EFF6FF", text: "#1E40AF" }
    case "unknown":
      return { dot: "#9CA3AF", label: "未学", bg: "#F9FAFB", text: "#6B7280" }
  }
}

function getPrimaryMeaningText(
  meanings: Array<{ pos?: string; meaning_cn?: string; meaning_en?: string }>,
): string {
  const firstMeaning = meanings[0]
  if (!firstMeaning) {
    return "暂无释义"
  }
  return firstMeaning.meaning_cn ?? firstMeaning.meaning_en ?? "暂无释义"
}

function formatReviewDate(value: string | null | undefined, status: UserWordStatus): string {
  if (!value) {
    return status === "unknown" ? "未开始" : "待安排"
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const reviewDate = new Date(`${value}T00:00:00`)
  if (Number.isNaN(reviewDate.getTime())) {
    return value
  }

  const diffDays = Math.round((reviewDate.getTime() - today.getTime()) / 86400000)
  if (diffDays <= -1) return "已到期"
  if (diffDays === 0) return "今天"
  if (diffDays === 1) return "明天"
  if (diffDays === 2) return "后天"
  return `${diffDays}天后`
}

function normalizeExamples(
  detail?: UserWordDetailResponse,
): Array<{ en: string; cn: string | null }> {
  if (!detail) {
    return []
  }

  return detail.word.example_sentences
    .map((example) => ({
      en: example.en ?? example.text ?? "",
      cn: example.cn ?? null,
    }))
    .filter((example) => example.en)
}

function mapSortKeyToApi(sortKey: SortKey): string {
  switch (sortKey) {
    case "word":
      return "word"
    case "next_review":
      return "next_review"
    case "recent":
      return "recent"
    case "familiarity":
    default:
      return "familiarity"
  }
}

function getLevelLabel(level: Level): string {
  return LEVEL_OPTIONS.find((item) => item.value === level)?.label ?? level.toUpperCase()
}

function WordRow({
  word,
  compact,
  expanded,
  detail,
  detailLoading,
  detailError,
  onToggle,
}: {
  word: UserWordBrief
  compact: boolean
  expanded: boolean
  detail?: UserWordDetailResponse
  detailLoading: boolean
  detailError?: string
  onToggle: () => void
}) {
  const cfg = statusConfig(word.status)
  const reviewText = formatReviewDate(word.next_review_date, word.status)
  const accuracy = word.times_seen > 0 ? Math.round((word.times_correct / word.times_seen) * 100) : 0
  const examples = normalizeExamples(detail)
  const meanings = detail?.word.meanings ?? word.meanings
  const tags = detail?.word.tags ?? []

  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      onToggle()
    }
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm transition-all duration-200">
      <div
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        aria-label={`${word.word} - 点击展开详情`}
        onClick={onToggle}
        onKeyDown={handleKeyDown}
        className="cursor-pointer"
      >
        <div className={cn("flex items-start gap-3 px-4", compact ? "py-3" : "py-4")}>
          <div className="flex shrink-0 flex-col items-center gap-1 pt-0.5">
            <div className="mt-0.5 h-2.5 w-2.5 rounded-full" style={{ backgroundColor: cfg.dot }} />
            {word.status === "reviewing" && reviewText === "今天" ? (
              <AlertTriangle className="mt-0.5 h-3 w-3" style={{ color: "#EF4444" }} />
            ) : null}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-base font-bold text-foreground">{word.word}</span>
              <span className="text-xs text-muted-foreground">{word.pronunciation ?? "/-/"}</span>
              <span
                aria-label="播放发音"
                role="button"
                tabIndex={0}
                onClick={(event) => event.stopPropagation()}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault()
                    event.stopPropagation()
                  }
                }}
                className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-muted"
              >
                <Volume2 className="h-3 w-3 text-muted-foreground" />
              </span>
            </div>

            <p className="mt-0.5 truncate text-sm text-muted-foreground">
              {getPrimaryMeaningText(word.meanings)}
            </p>

            {!compact ? (
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <Progress value={word.familiarity} className="h-1.5 w-20" />
                  <span className="text-[11px] font-semibold" style={{ color: cfg.dot }}>
                    {word.familiarity}%
                  </span>
                </div>
                <span className="text-[11px] text-muted-foreground">下次复习: {reviewText}</span>
                <span className="text-[11px] text-muted-foreground">
                  遇到 {word.times_seen} 次 · 正确 {word.times_correct} 次
                </span>
              </div>
            ) : null}
          </div>

          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <span
              className="rounded-full px-2 py-0.5 text-[10px] font-bold"
              style={{ backgroundColor: cfg.bg, color: cfg.text }}
            >
              {cfg.label}
            </span>
            <span className="text-muted-foreground/50">
              {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </span>
          </div>
        </div>
      </div>

      {expanded ? (
        <div className="space-y-3 border-t border-border px-4 py-4" style={{ backgroundColor: "#F9FAFB" }}>
          {detailLoading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              正在加载词汇详情...
            </div>
          ) : detailError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">
              {detailError}
            </div>
          ) : (
            <>
              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">释义</p>
                <div className="space-y-1.5">
                  {meanings.map((meaning, index) => (
                    <p key={`${word.word_id}-meaning-${index}`} className="text-sm text-foreground">
                      {meaning.pos ? `${meaning.pos}. ` : ""}
                      {meaning.meaning_cn ?? meaning.meaning_en ?? "暂无释义"}
                    </p>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">例句</p>
                {examples.length > 0 ? (
                  <div className="space-y-2">
                    {examples.map((example, index) => (
                      <div key={`${word.word_id}-example-${index}`} className="rounded-xl border border-border bg-card p-3">
                        <p className="text-sm italic text-foreground">{example.en}</p>
                        {example.cn ? <p className="mt-1 text-xs text-muted-foreground">{example.cn}</p> : null}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-border bg-card p-3 text-sm text-muted-foreground">
                    暂无例句数据。
                  </div>
                )}
              </div>

              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">学习信息</p>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 rounded-lg px-2 py-1" style={{ backgroundColor: "#EEF2FF" }}>
                    <BookOpen className="h-3 w-3 text-primary" />
                    <span className="text-[11px] text-primary">等级: {getLevelLabel(word.level)}</span>
                  </div>
                  <div className="flex items-center gap-1 rounded-lg px-2 py-1" style={{ backgroundColor: "#F0FDF4" }}>
                    <CheckCircle2 className="h-3 w-3" style={{ color: "#16A34A" }} />
                    <span className="text-[11px]" style={{ color: "#166534" }}>
                      正确率: {accuracy}%
                    </span>
                  </div>
                  <div className="flex items-center gap-1 rounded-lg px-2 py-1" style={{ backgroundColor: "#F9FAFB" }}>
                    <Clock className="h-3 w-3 text-muted-foreground" />
                    <span className="text-[11px] text-muted-foreground">下次: {reviewText}</span>
                  </div>
                </div>
                {tags.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {tags.map((tag) => (
                      <Badge key={`${word.word_id}-${tag}`} variant="secondary" className="rounded-full text-[10px]">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                ) : null}
              </div>
            </>
          )}
        </div>
      ) : null}
    </div>
  )
}

export default function VocabPageClient() {
  const [refreshKey, setRefreshKey] = useState(0)
  const [activeLevel, setActiveLevel] = useState<Level | null>(null)
  const [activeStatus, setActiveStatus] = useState<UserWordStatus | "all">("all")
  const [searchQuery, setSearchQuery] = useState("")
  const deferredSearchQuery = useDeferredValue(searchQuery.trim())
  const [sortKey, setSortKey] = useState<SortKey>("recent")
  const [compact, setCompact] = useState(false)
  const [showSort, setShowSort] = useState(false)
  const [stats, setStats] = useState<UserWordStatsResponse | null>(null)
  const [words, setWords] = useState<UserWordBrief[]>([])
  const [loading, setLoading] = useState(true)
  const [statsLoading, setStatsLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [expandedWordId, setExpandedWordId] = useState<string | null>(null)
  const [detailCache, setDetailCache] = useState<Record<string, UserWordDetailResponse>>({})
  const [detailLoadingMap, setDetailLoadingMap] = useState<Record<string, boolean>>({})
  const [detailErrorMap, setDetailErrorMap] = useState<Record<string, string>>({})
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(0)
  const [total, setTotal] = useState(0)

  const activeStatusValue = activeStatus === "all" ? undefined : activeStatus

  const statusFilters = useMemo(
    () => [
      { key: "all" as const, label: "全部", count: stats?.total ?? 0, color: "#374151", bg: "#F3F4F6" },
      { key: "mastered" as const, label: "已掌握", count: stats?.mastered ?? 0, color: "#16A34A", bg: "#F0FDF4" },
      { key: "learning" as const, label: "学习中", count: stats?.learning ?? 0, color: "#D97706", bg: "#FFFBEB" },
      { key: "reviewing" as const, label: "待复习", count: stats?.reviewing ?? 0, color: "#2563EB", bg: "#EFF6FF" },
      { key: "unknown" as const, label: "未学", count: stats?.unknown ?? 0, color: "#6B7280", bg: "#F9FAFB" },
    ],
    [stats],
  )

  useEffect(() => {
    if (activeLevel) {
      return
    }

    let cancelled = false

    async function loadInitialLevel() {
      const token = getAuthToken()
      if (!token) {
        if (!cancelled) {
          setError("登录状态已失效，请重新登录")
          setLoading(false)
          setStatsLoading(false)
        }
        return
      }

      try {
        const me = await getMe(token)
        if (!cancelled) {
          setActiveLevel(me.current_level)
        }
      } catch (err) {
        if (!cancelled) {
          const message = err instanceof ApiError ? err.message : "加载词汇设置失败"
          setError(message)
          setLoading(false)
          setStatsLoading(false)
        }
      }
    }

    void loadInitialLevel()

    return () => {
      cancelled = true
    }
  }, [activeLevel, refreshKey])

  useEffect(() => {
    if (!activeLevel) {
      return
    }

    const resolvedLevel = activeLevel
    let cancelled = false

    async function loadStats() {
      const token = getAuthToken()
      if (!token) {
        if (!cancelled) {
          setError("登录状态已失效，请重新登录")
          setStatsLoading(false)
        }
        return
      }

      setStatsLoading(true)
      try {
        const response = await getMyWordStats(token, resolvedLevel)
        if (!cancelled) {
          setStats(response)
        }
      } catch (err) {
        if (!cancelled) {
          const message = err instanceof ApiError ? err.message : "加载词汇统计失败"
          setError(message)
        }
      } finally {
        if (!cancelled) {
          setStatsLoading(false)
        }
      }
    }

    void loadStats()

    return () => {
      cancelled = true
    }
  }, [activeLevel, refreshKey])

  useEffect(() => {
    if (!activeLevel) {
      return
    }

    const resolvedLevel = activeLevel
    let cancelled = false

    async function loadWords() {
      const token = getAuthToken()
      if (!token) {
        if (!cancelled) {
          setError("登录状态已失效，请重新登录")
          setLoading(false)
        }
        return
      }

      setLoading(true)
      setError(null)
      setExpandedWordId(null)

      try {
        const response = await getMyWords(token, {
          status: activeStatusValue,
          level: resolvedLevel,
          q: deferredSearchQuery || undefined,
          sort: mapSortKeyToApi(sortKey),
          page: 1,
          page_size: 50,
        })

        if (cancelled) {
          return
        }

        setWords(response.items)
        setPage(response.page)
        setTotal(response.total)
        setTotalPages(response.total_pages)
      } catch (err) {
        if (!cancelled) {
          const message = err instanceof ApiError ? err.message : "加载词汇列表失败"
          setError(message)
          setWords([])
          setPage(1)
          setTotal(0)
          setTotalPages(0)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadWords()

    return () => {
      cancelled = true
    }
  }, [activeLevel, activeStatusValue, deferredSearchQuery, refreshKey, sortKey])

  async function handleLoadMore() {
    if (!activeLevel || loadingMore || page >= totalPages) {
      return
    }

    const resolvedLevel = activeLevel
    const token = getAuthToken()
    if (!token) {
      setError("登录状态已失效，请重新登录")
      return
    }

    setLoadingMore(true)
    setError(null)

    try {
      const response = await getMyWords(token, {
        status: activeStatusValue,
        level: resolvedLevel,
        q: deferredSearchQuery || undefined,
        sort: mapSortKeyToApi(sortKey),
        page: page + 1,
        page_size: 50,
      })

      setWords((current) => [...current, ...response.items])
      setPage(response.page)
      setTotal(response.total)
      setTotalPages(response.total_pages)
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "加载更多词汇失败"
      setError(message)
    } finally {
      setLoadingMore(false)
    }
  }

  async function handleToggleWord(wordId: string) {
    if (expandedWordId === wordId) {
      setExpandedWordId(null)
      return
    }

    setExpandedWordId(wordId)
    if (detailCache[wordId] || detailLoadingMap[wordId]) {
      return
    }

    const token = getAuthToken()
    if (!token) {
      setError("登录状态已失效，请重新登录")
      return
    }

    setDetailLoadingMap((current) => ({ ...current, [wordId]: true }))
    setDetailErrorMap((current) => {
      const next = { ...current }
      delete next[wordId]
      return next
    })

    try {
      const detail = await getMyWordDetail(wordId, token)
      setDetailCache((current) => ({ ...current, [wordId]: detail }))
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "加载词汇详情失败"
      setDetailErrorMap((current) => ({ ...current, [wordId]: message }))
    } finally {
      setDetailLoadingMap((current) => ({ ...current, [wordId]: false }))
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-background font-sans">
      <div
        className="sticky top-0 z-30 border-b border-border bg-background/95"
        style={{ backdropFilter: "blur(12px)" }}
      >
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 pt-4 pb-2">
          <div>
            <h1 className="text-lg font-bold text-foreground">我的词汇本</h1>
            <p className="mt-1 text-xs text-muted-foreground">
              {statsLoading
                ? "正在同步词汇统计..."
                : `今日待复习 ${stats?.due_today ?? 0} 个，明日待复习 ${stats?.due_tomorrow ?? 0} 个`}
            </p>
          </div>
          <button
            onClick={() => setCompact((value) => !value)}
            className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-muted"
            title={compact ? "展开视图" : "紧凑视图"}
          >
            {compact ? (
              <LayoutList className="h-4 w-4 text-muted-foreground" />
            ) : (
              <LayoutGrid className="h-4 w-4 text-muted-foreground" />
            )}
          </button>
        </div>

        <div className="mx-auto max-w-2xl px-4 pb-2">
          <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-none">
            {LEVEL_OPTIONS.map((level) => (
              <button
                key={level.value}
                onClick={() => setActiveLevel(level.value)}
                className={cn(
                  "shrink-0 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors",
                  activeLevel === level.value ? "font-semibold text-primary" : "text-muted-foreground hover:text-foreground",
                )}
                style={
                  activeLevel === level.value
                    ? { borderBottom: "2px solid #4F46E5" }
                    : { borderBottom: "2px solid transparent" }
                }
              >
                {level.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mx-auto max-w-2xl px-4 pb-3">
          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {statusFilters.map((filter) => (
              <button
                key={filter.key}
                onClick={() => setActiveStatus(filter.key)}
                className={cn(
                  "flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors",
                  activeStatus === filter.key ? "border-transparent" : "border-border bg-card",
                )}
                style={
                  activeStatus === filter.key
                    ? { backgroundColor: filter.bg, color: filter.color, border: `1.5px solid ${filter.color}40` }
                    : { color: "#6B7280" }
                }
              >
                {filter.label}
                <span
                  className="rounded-md px-1 py-0.5 text-[10px] tabular-nums"
                  style={{
                    backgroundColor: activeStatus === filter.key ? `${filter.color}20` : "#F3F4F6",
                    color: activeStatus === filter.key ? filter.color : "#9CA3AF",
                  }}
                >
                  {filter.count.toLocaleString()}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 pb-3">
          <div className="relative flex-1">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="搜索单词或中文释义..."
              className="h-9 rounded-xl pl-9 text-sm"
            />
          </div>
          <div className="relative">
            <div
              role="button"
              tabIndex={0}
              onClick={() => setShowSort((value) => !value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault()
                  setShowSort((value) => !value)
                }
              }}
              className="flex h-9 cursor-pointer select-none items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {SORT_OPTIONS.find((item) => item.key === sortKey)?.label}
              <ChevronDown className="h-3.5 w-3.5" />
            </div>
            {showSort ? (
              <div className="absolute top-full right-0 z-50 mt-1 min-w-[130px] overflow-hidden rounded-xl border border-border bg-card shadow-lg">
                {SORT_OPTIONS.map((option) => (
                  <button
                    key={option.key}
                    onClick={() => {
                      setSortKey(option.key)
                      setShowSort(false)
                    }}
                    className={cn(
                      "w-full px-4 py-2.5 text-left text-sm transition-colors hover:bg-muted",
                      sortKey === option.key ? "font-semibold text-primary" : "text-foreground",
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <main className="mx-auto flex-1 w-full max-w-2xl px-4 py-3 pb-24">
        {error ? (
          <Card className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="space-y-2">
                <p>{error}</p>
                <Button
                  variant="outline"
                  className="h-9 rounded-lg border-red-200 text-red-600 hover:bg-red-100"
                  onClick={() => setRefreshKey((value) => value + 1)}
                >
                  重试
                </Button>
              </div>
            </div>
          </Card>
        ) : loading || !activeLevel ? (
          <Card className="rounded-2xl border border-border p-6 shadow-sm">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              正在加载词汇列表...
            </div>
          </Card>
        ) : words.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Search className="mb-3 h-10 w-10 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">
              {deferredSearchQuery ? "没有找到匹配的单词" : "当前筛选条件下还没有词汇记录"}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {words.map((word) => (
              <WordRow
                key={word.word_id}
                word={word}
                compact={compact}
                expanded={expandedWordId === word.word_id}
                detail={detailCache[word.word_id]}
                detailLoading={Boolean(detailLoadingMap[word.word_id])}
                detailError={detailErrorMap[word.word_id]}
                onToggle={() => void handleToggleWord(word.word_id)}
              />
            ))}

            <div className="py-4 text-center text-xs text-muted-foreground">
              已加载 {words.length} / {total} 个单词
            </div>

            {page < totalPages ? (
              <div className="flex justify-center pb-4">
                <Button
                  variant="outline"
                  className="rounded-xl"
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                >
                  {loadingMore ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      加载中...
                    </>
                  ) : (
                    "加载更多"
                  )}
                </Button>
              </div>
            ) : null}
          </div>
        )}
      </main>

      <AppBottomNav active="vocab" />
    </div>
  )
}
