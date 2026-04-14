"use client"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Sparkles,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Slider } from "@/components/ui/slider"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { generateStory } from "@/lib/api/stories"
import { ApiError, getAuthToken } from "@/lib/api/client"
import { setCurrentStoryId } from "@/lib/app-state"
import { getStorySelection, type StorySelectionWord } from "@/lib/api/story-selection"

// ── Data ──────────────────────────────────────────────────────────────────────

const MODES = [
  { id: "theme", label: "主题创作" },
  { id: "free", label: "自由描述" },
  { id: "series", label: "续写连载" },
]

const THEMES = [
  { id: "scifi", emoji: "🚀", label: "科幻" },
  { id: "mystery", emoji: "🔍", label: "悬疑" },
  { id: "fantasy", emoji: "🏰", label: "奇幻" },
  { id: "travel", emoji: "🌍", label: "旅行" },
  { id: "business", emoji: "💼", label: "商业" },
  { id: "romance", emoji: "💕", label: "爱情" },
  { id: "campus", emoji: "🏫", label: "校园" },
  { id: "sports", emoji: "⚽", label: "体育" },
]

const LENGTHS = [
  { id: "short", label: "短篇", sub: "200词" },
  { id: "medium", label: "中篇", sub: "400词" },
  { id: "long", label: "长篇", sub: "600词" },
]

const GENERATION_STEPS = ["分析词汇", "构建情节", "生成故事", "质量检查"]

// ── Component ─────────────────────────────────────────────────────────────────

export default function StoryCreatePage() {
  const router = useRouter()
  const [mode, setMode] = useState("theme")
  const [selectedThemes, setSelectedThemes] = useState<string[]>([])
  const [description, setDescription] = useState("")
  const [descOpen, setDescOpen] = useState(false)
  const [length, setLength] = useState("medium")
  const [newWordCount, setNewWordCount] = useState(6)
  const [includeReview, setIncludeReview] = useState(true)
  const [serialMode, setSerialMode] = useState(false)
  const [newWords, setNewWords] = useState<StorySelectionWord[]>([])
  const [reviewWords, setReviewWords] = useState<StorySelectionWord[]>([])
  const [dueReviewTotal, setDueReviewTotal] = useState(0)
  const [previewLoading, setPreviewLoading] = useState(true)
  const [previewError, setPreviewError] = useState<string | null>(null)
  const [excludedWordIds, setExcludedWordIds] = useState<string[]>([])
  const [isGenerating, setIsGenerating] = useState(false)
  const [generationProgress, setGenerationProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const requestVersionRef = useRef(0)
  const previewRequestVersionRef = useRef(0)
  const generationStep = Math.min(
    Math.floor((generationProgress / 100) * GENERATION_STEPS.length),
    GENERATION_STEPS.length - 1,
  )

  const toggleTheme = (id: string) => {
    setSelectedThemes((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    )
  }

  const handleNewWordCount = (val: number[]) => {
    setNewWordCount(val[0] ?? 6)
    setExcludedWordIds([])
  }

  const refreshWords = () => {
    if (previewLoading) return

    const currentWordIds = [...newWords, ...reviewWords].map((word) => word.word_id)
    if (currentWordIds.length === 0) return

    setExcludedWordIds((prev) => {
      const seen = new Set(prev)
      const next = [...prev]
      for (const wordId of currentWordIds) {
        if (!seen.has(wordId)) {
          seen.add(wordId)
          next.push(wordId)
        }
      }
      return next
    })
  }

  function cancelGenerating() {
    requestVersionRef.current += 1
    setIsGenerating(false)
    setGenerationProgress(0)
  }

  const handleGenerate = async () => {
    if (mode === "theme" && selectedThemes.length === 0) {
      setError("请选择至少一个主题")
      return
    }

    const token = getAuthToken()
    if (!token) {
      setError("登录状态已失效，请重新登录")
      return
    }

    setError(null)
    setIsGenerating(true)
    setGenerationProgress(3)
    const currentVersion = requestVersionRef.current + 1
    requestVersionRef.current = currentVersion

    const selectedThemeLabel = THEMES.find((item) => item.id === selectedThemes[0])?.label
    const promptBits: string[] = []
    if (description.trim()) promptBits.push(description.trim())
    if (mode === "series" || serialMode) promptBits.push("请使用连载叙事风格，预留下一章节悬念。")

    try {
      const story = await generateStory(
        {
          theme: mode === "free" ? undefined : selectedThemeLabel,
          custom_prompt: promptBits.length > 0 ? promptBits.join(" ") : undefined,
          story_length: length as "short" | "medium" | "long",
          new_word_count: newWordCount,
          include_review: includeReview,
        },
        token,
      )

      if (requestVersionRef.current !== currentVersion) return
      setGenerationProgress(100)
      setCurrentStoryId(story.id)
      router.push("/story/read")
    } catch (err) {
      if (requestVersionRef.current !== currentVersion) return
      const message = err instanceof ApiError ? err.message : "故事生成失败，请稍后重试"
      setError(message)
      setIsGenerating(false)
      setGenerationProgress(0)
    }
  }

  useEffect(() => {
    if (!isGenerating) return
    const interval = setInterval(() => {
      setGenerationProgress((prev) => {
        if (prev >= 97) return prev
        if (prev >= 90) return prev + 1
        return prev + 3
      })
    }, 180)
    return () => clearInterval(interval)
  }, [isGenerating])

  useEffect(() => {
    let cancelled = false
    const timer = window.setTimeout(async () => {
      const token = getAuthToken()
      const currentVersion = previewRequestVersionRef.current + 1
      previewRequestVersionRef.current = currentVersion

      if (!token) {
        if (!cancelled && previewRequestVersionRef.current === currentVersion) {
          setPreviewError("登录状态已失效，请重新登录")
          setPreviewLoading(false)
          setNewWords([])
          setReviewWords([])
          setDueReviewTotal(0)
        }
        return
      }

      setPreviewLoading(true)
      setPreviewError(null)

      try {
        const response = await getStorySelection(
          {
            new_word_count: newWordCount,
            include_review: includeReview,
            exclude_word_ids: excludedWordIds,
          },
          token,
        )

        if (cancelled || previewRequestVersionRef.current !== currentVersion) return

        if (response.target_words.length === 0 && excludedWordIds.length > 0) {
          setExcludedWordIds([])
          return
        }

        setNewWords(response.new_words)
        setReviewWords(response.review_words)
        setDueReviewTotal(response.due_review_total)
      } catch (err) {
        if (cancelled || previewRequestVersionRef.current !== currentVersion) return
        const message = err instanceof ApiError ? err.message : "获取目标词预览失败，请稍后重试"
        setPreviewError(message)
        setNewWords([])
        setReviewWords([])
        setDueReviewTotal(0)
      } finally {
        if (!cancelled && previewRequestVersionRef.current === currentVersion) {
          setPreviewLoading(false)
        }
      }
    }, 250)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [excludedWordIds, includeReview, newWordCount])

  // ── Loading Screen ─────────────────────────────────────────────────────────
  if (isGenerating) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center px-6 font-sans"
        style={{ background: "linear-gradient(135deg, #EEF2FF 0%, #F5F3FF 100%)" }}
      >
        {/* Animated icon */}
        <div className="relative mb-8">
          <div
            className="w-24 h-24 rounded-3xl flex items-center justify-center shadow-2xl"
            style={{ background: "linear-gradient(135deg, #4F46E5, #7C3AED)", boxShadow: "0 12px 40px rgba(79,70,229,0.4)" }}
          >
            <Sparkles className="w-10 h-10 text-white animate-pulse" />
          </div>
          {/* Orbiting dot */}
          <div
            className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-amber-400 shadow-md"
            style={{ animation: "spin 1.5s linear infinite", transformOrigin: "calc(50% + 52px) calc(50% + 52px)" }}
          />
        </div>

        <h2 className="text-xl font-bold text-foreground text-center mb-2">
          正在为你创作故事...
        </h2>
        <p className="text-sm text-muted-foreground text-center mb-8">
          AI 正在生成专属的英语学习故事
        </p>

        {/* Progress bar */}
        <div className="w-full max-w-xs mb-6">
          <div className="h-2 bg-white/70 rounded-full overflow-hidden shadow-inner">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${generationProgress}%`,
                background: "linear-gradient(90deg, #4F46E5, #7C3AED, #EC4899)",
              }}
            />
          </div>
          <p className="text-xs text-muted-foreground text-center mt-2 tabular-nums">
            {Math.round(generationProgress)}%
          </p>
        </div>

        {/* Generation steps */}
        <div className="flex items-center gap-2 flex-wrap justify-center">
          {GENERATION_STEPS.map((step, idx) => {
            const isDone = idx < generationStep
            const isActive = idx === generationStep
            return (
              <div key={step} className="flex items-center gap-1.5">
                <div
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-300",
                    isDone
                      ? "bg-green-100 text-green-700"
                      : isActive
                      ? "bg-primary text-white shadow-md"
                      : "bg-white/60 text-muted-foreground"
                  )}
                >
                  {isDone && <Check className="w-3 h-3" strokeWidth={3} />}
                  {isActive && (
                    <span className="w-3 h-3 rounded-full border-2 border-white/50 border-t-white animate-spin inline-block" />
                  )}
                  {step}
                </div>
                {idx < GENERATION_STEPS.length - 1 && (
                  <span className="text-muted-foreground text-xs">→</span>
                )}
              </div>
            )
          })}
        </div>

        <button
          className="mt-10 text-sm text-muted-foreground hover:text-foreground transition-colors"
          onClick={cancelGenerating}
        >
          取消生成
        </button>
      </div>
    )
  }

  // ── Main Form ──────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-background font-sans">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-card/95 border-b border-border" style={{ backdropFilter: "blur(12px)" }}>
        <div className="max-w-2xl mx-auto flex items-center gap-3 px-5 h-14">
          <Link href="/dashboard" className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-muted transition-colors">
            <ArrowLeft className="w-5 h-5 text-foreground" strokeWidth={2} />
          </Link>
          <h1 className="text-base font-semibold text-foreground">创建你的故事</h1>
        </div>
      </header>

      {/* Scrollable content */}
      <main className="max-w-2xl mx-auto px-5 pt-5 pb-32 space-y-5">

        {/* ── Section 1: Creation Mode ── */}
        <div>
          <div
            className="flex items-center p-1 rounded-xl gap-1"
            style={{ backgroundColor: "#F3F4F6" }}
          >
            {MODES.map((m) => (
              <button
                key={m.id}
                onClick={() => setMode(m.id)}
                className={cn(
                  "flex-1 py-2 text-sm font-semibold rounded-lg transition-all duration-200",
                  mode === m.id
                    ? "bg-card text-primary shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Section 2: Theme Selection (主题创作 mode) ── */}
        {mode === "theme" && (
          <Card className="p-4 rounded-xl border border-border shadow-sm">
            <p className="text-sm font-semibold text-foreground mb-3">选择故事主题</p>
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
              {THEMES.map((t) => {
                const isSelected = selectedThemes.includes(t.id)
                return (
                  <button
                    key={t.id}
                    onClick={() => toggleTheme(t.id)}
                    className={cn(
                      "shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-full text-sm font-medium transition-all duration-200 border",
                      isSelected
                        ? "bg-primary text-primary-foreground border-primary shadow-sm"
                        : "bg-background text-foreground border-border hover:border-primary/40"
                    )}
                  >
                    <span className="text-base">{t.emoji}</span>
                    {t.label}
                  </button>
                )
              })}
            </div>
          </Card>
        )}

        {/* Free description mode */}
        {mode === "free" && (
          <Card className="p-4 rounded-xl border border-border shadow-sm">
            <p className="text-sm font-semibold text-foreground mb-3">描述你想要的故事</p>
            <Textarea
              placeholder="例如：一个来自未来的旅行者回到了古代中国，他需要用现代知识帮助一个村庄解决危机..."
              className="resize-none border-border rounded-xl text-sm leading-relaxed min-h-[100px]"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={200}
            />
            <p className="text-xs text-muted-foreground text-right mt-1.5">{description.length}/200</p>
          </Card>
        )}

        {/* ── Section 3: Optional description (主题/连载 mode) ── */}
        {mode !== "free" && (
          <Card className="rounded-xl border border-border shadow-sm overflow-hidden">
            <button
              onClick={() => setDescOpen((v) => !v)}
              className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-muted/40 transition-colors"
            >
              <span className="text-sm font-semibold text-foreground">描述你想要的故事（可选）</span>
              {descOpen ? (
                <ChevronUp className="w-4 h-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="w-4 h-4 text-muted-foreground" />
              )}
            </button>
            {descOpen && (
              <div className="px-4 pb-4">
                <Textarea
                  placeholder="例如：一个来自未来的旅行者回到了古代中国，他需要用现代知识帮助一个村庄解决危机..."
                  className="resize-none border-border rounded-xl text-sm leading-relaxed min-h-[90px]"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={200}
                />
                <p className="text-xs text-muted-foreground text-right mt-1.5">{description.length}/200</p>
              </div>
            )}
          </Card>
        )}

        {/* ── Section 4: Learning Parameters ── */}
        <Card className="p-4 rounded-xl border border-border shadow-sm space-y-5">
          <p className="text-sm font-semibold text-foreground">学习参数</p>

          {/* Story length */}
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-2.5">故事长度</p>
            <div className="grid grid-cols-3 gap-2">
              {LENGTHS.map((l) => (
                <button
                  key={l.id}
                  onClick={() => setLength(l.id)}
                  className={cn(
                    "flex flex-col items-center py-3 rounded-xl border-2 transition-all duration-200",
                    length === l.id
                      ? "border-primary bg-primary/5"
                      : "border-border bg-background hover:border-primary/30"
                  )}
                >
                  <span className={cn("text-sm font-bold", length === l.id ? "text-primary" : "text-foreground")}>
                    {l.label}
                  </span>
                  <span className="text-[11px] text-muted-foreground mt-0.5">{l.sub}</span>
                </button>
              ))}
            </div>
          </div>

          {/* New word count slider */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-medium text-muted-foreground">新词数量</p>
              <span className="text-sm font-bold text-primary tabular-nums">{newWordCount} 个新词</span>
            </div>
            <Slider
              min={3}
              max={10}
              step={1}
              value={[newWordCount]}
              onValueChange={handleNewWordCount}
              className="w-full"
            />
            <div className="flex justify-between mt-1.5">
              <span className="text-[10px] text-muted-foreground">3个（轻松）</span>
              <span className="text-[10px] text-muted-foreground">10个（挑战）</span>
            </div>
          </div>

          {/* Include review words toggle */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">包含待复习词</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {previewLoading ? "正在检测待复习词..." : `系统检测到 ${dueReviewTotal} 个词需要复习`}
              </p>
            </div>
            <Switch
              checked={includeReview}
              onCheckedChange={(checked) => {
                setIncludeReview(checked)
                setExcludedWordIds([])
              }}
            />
          </div>

          {/* Serial mode toggle */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">开启连载模式</p>
              <p className="text-xs text-muted-foreground mt-0.5">故事将分章节持续更新</p>
            </div>
            <Switch
              checked={serialMode}
              onCheckedChange={setSerialMode}
            />
          </div>
        </Card>

        {/* ── Section 5: Target Words Preview ── */}
        <Card className="p-4 rounded-xl border border-border shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-semibold text-foreground">本次学习目标单词</p>
          </div>

          {/* New words */}
          <div className="mb-4">
            <div className="flex items-center gap-2 mb-2.5">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">新词</span>
              <span
                className="text-[10px] font-bold px-1.5 py-0.5 rounded-md"
                style={{ backgroundColor: "#FFFBEB", color: "#B45309", border: "1px solid #FDE68A" }}
              >
                {newWords.length} 个
              </span>
            </div>
            {newWords.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {newWords.map((word) => (
                  <Badge
                    key={word.word_id}
                    className="text-xs font-medium px-2.5 py-1 rounded-lg"
                    style={{ backgroundColor: "#FFFBEB", color: "#92400E", border: "1px solid #FDE68A" }}
                  >
                    {word.word}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                {previewLoading ? "正在匹配新词..." : "当前没有匹配到可用新词"}
              </p>
            )}
          </div>

          {/* Review words */}
          {includeReview && (
            <div className="mb-4">
              <div className="flex items-center gap-2 mb-2.5">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">复习</span>
                <span
                  className="text-[10px] font-bold px-1.5 py-0.5 rounded-md"
                  style={{ backgroundColor: "#EEF2FF", color: "#4338CA", border: "1px solid #C7D2FE" }}
                >
                  {reviewWords.length} 个
                </span>
              </div>
              {reviewWords.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {reviewWords.map((word) => (
                    <Badge
                      key={word.word_id}
                      className="text-xs font-medium px-2.5 py-1 rounded-lg"
                      style={{ backgroundColor: "#EEF2FF", color: "#4338CA", border: "1px solid #C7D2FE" }}
                    >
                      {word.word}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  {previewLoading ? "正在匹配复习词..." : "当前没有可加入本篇的复习词"}
                </p>
              )}
            </div>
          )}

          {previewError && (
            <p className="mb-4 text-xs text-red-500">{previewError}</p>
          )}

          {/* Refresh button */}
          <div className="flex justify-end">
            <button
              onClick={refreshWords}
              disabled={previewLoading}
              className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors px-2.5 py-1.5 rounded-lg hover:bg-muted"
            >
              <RefreshCw className={cn("w-3.5 h-3.5", previewLoading && "animate-spin")} />
              {previewLoading ? "匹配中..." : "换一批"}
            </button>
          </div>
        </Card>

      </main>

      {/* Fixed bottom CTA */}
      <div
        className="fixed bottom-0 left-0 right-0 px-5 py-4 border-t border-border"
        style={{ backgroundColor: "rgba(249,250,251,0.97)", backdropFilter: "blur(12px)" }}
      >
        <div className="max-w-2xl mx-auto">
          <Button
            onClick={handleGenerate}
            className="w-full h-12 rounded-xl text-base font-bold gap-2"
            style={{
              background: "linear-gradient(135deg, #4F46E5, #7C3AED)",
              boxShadow: "0 4px 16px rgba(79,70,229,0.35)",
            }}
          >
            <Sparkles className="w-5 h-5" />
            生成故事
          </Button>
          {error && <p className="text-xs text-red-500 mt-2 text-center">{error}</p>}
        </div>
      </div>
    </div>
  )
}
