"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { Bell, BookOpen, ChevronRight, Flame, RefreshCw, Sparkles, Star, Zap } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { AppBottomNav } from "@/components/layout/app-bottom-nav"
import { ApiError, getAuthToken } from "@/lib/api/client"
import { getMe } from "@/lib/api/users"
import { getReviewSummary } from "@/lib/api/review"
import { getStoryList, type StorySummary } from "@/lib/api/stories"
import { getStatisticsOverview } from "@/lib/api/statistics"
import { setCurrentStoryId } from "@/lib/app-state"

const LEVEL_WORD_COUNT: Record<string, number> = {
  zhongkao: 1600,
  gaokao: 3500,
  cet4: 4500,
  cet6: 6000,
  kaoyan: 7000,
}

function formatTimeAgo(value: string): string {
  const ts = Date.parse(value)
  if (Number.isNaN(ts)) return "刚刚"
  const diffHours = Math.max(0, Math.floor((Date.now() - ts) / 1000 / 3600))
  if (diffHours < 24) return "今天"
  if (diffHours < 48) return "昨天"
  return `${Math.floor(diffHours / 24)}天前`
}

export default function DashboardPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [nickname, setNickname] = useState("学习者")
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [level, setLevel] = useState("cet4")
  const [streakDays, setStreakDays] = useState(0)
  const [masteredWords, setMasteredWords] = useState(0)
  const [reviewingWords, setReviewingWords] = useState(0)
  const [learningWords, setLearningWords] = useState(0)
  const [dueToday, setDueToday] = useState(0)
  const [recentStories, setRecentStories] = useState<StorySummary[]>([])

  useEffect(() => {
    let mounted = true

    async function loadDashboard() {
      setLoading(true)
      setError(null)
      const token = getAuthToken()
      if (!token) {
        if (mounted) {
          setError("请先登录")
          setLoading(false)
        }
        return
      }

      try {
        const [me, overview, review, stories] = await Promise.all([
          getMe(token),
          getStatisticsOverview(token),
          getReviewSummary(token),
          getStoryList(token, 1, 5),
        ])

        if (!mounted) return
        setNickname(me.nickname || "学习者")
        setAvatarUrl(me.avatar_url ?? null)
        setLevel(me.current_level)
        setStreakDays(overview.streak_days)
        setMasteredWords(overview.mastered_words)
        setReviewingWords(overview.reviewing_words)
        setLearningWords(overview.learning_words)
        setDueToday(review.due_today)
        setRecentStories(stories.items)
      } catch (err) {
        if (!mounted) return
        const message = err instanceof ApiError ? err.message : "加载仪表盘失败"
        setError(message)
      } finally {
        if (mounted) setLoading(false)
      }
    }

    loadDashboard()
    return () => {
      mounted = false
    }
  }, [])

  const levelTotal = LEVEL_WORD_COUNT[level] ?? 4500
  const progressPercent = useMemo(() => {
    if (levelTotal <= 0) return 0
    return Math.max(0, Math.min(100, Math.round((masteredWords / levelTotal) * 100)))
  }, [levelTotal, masteredWords])
  const ongoingStory = recentStories.find((story) => !story.is_completed) ?? null
  const avatarInitial = nickname.trim().slice(0, 1) || "你"
  const reviewNoticeCount = dueToday

  return (
    <div className="min-h-screen bg-background font-sans">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-card/95 border-b border-border" style={{ backdropFilter: "blur(12px)" }}>
        <div className="max-w-2xl mx-auto flex items-center justify-between px-5 h-14">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center shadow-sm"
              style={{ background: "linear-gradient(135deg, #4F46E5, #7C3AED)" }}
            >
              <BookOpen className="w-4 h-4 text-white" strokeWidth={2.5} />
            </div>
            <span className="text-base font-bold text-foreground tracking-tight">WordStory</span>
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-3">
            <Link
              href="/review"
              className="relative w-9 h-9 rounded-full flex items-center justify-center hover:bg-muted transition-colors"
              aria-label="查看复习提醒"
            >
              <Bell className="w-5 h-5 text-muted-foreground" strokeWidth={1.8} />
              {reviewNoticeCount > 0 && (
                <span
                  className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500"
                  title={`${reviewNoticeCount} 个待复习词汇`}
                />
              )}
            </Link>
            <Link
              href="/settings"
              className="rounded-full"
              aria-label="前往个人设置"
            >
              <Avatar className="w-9 h-9 shadow-sm">
                {avatarUrl ? <AvatarImage src={avatarUrl} alt={`${nickname} 的头像`} /> : null}
                <AvatarFallback
                  className="text-white text-sm font-bold"
                  style={{ background: "linear-gradient(135deg, #4F46E5, #7C3AED)" }}
                >
                  {avatarInitial}
                </AvatarFallback>
              </Avatar>
            </Link>
          </div>
        </div>
      </header>

      {/* Scrollable Content */}
      <main className="max-w-2xl mx-auto px-5 pt-5 pb-28 space-y-6">

        {/* ── Section 1: Welcome & Overview ── */}
        <section>
          {/* Greeting row */}
          <div className="flex items-start justify-between mb-4">
            <div>
              <h1 className="text-xl font-bold text-foreground leading-tight">
                欢迎回来，{nickname}！
              </h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                {loading ? "正在同步学习数据..." : "继续今天的学习计划"}
              </p>
            </div>
            <Badge
              className="shrink-0 mt-0.5 px-2.5 py-1 text-xs font-semibold rounded-full"
              style={{ backgroundColor: "#EEF2FF", color: "#4F46E5", border: "1px solid #C7D2FE" }}
            >
              {level.toUpperCase()}
            </Badge>
          </div>

          {/* Stat cards row */}
          <div className="grid grid-cols-3 gap-3 mb-4">
            {/* Streak */}
            <Card className="p-3 rounded-xl border-0 shadow-sm text-center" style={{ backgroundColor: "#FFF7ED" }}>
              <div className="flex justify-center mb-1.5">
                <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ backgroundColor: "#FED7AA" }}>
                  <Flame className="w-4 h-4" style={{ color: "#EA580C" }} />
                </div>
              </div>
              <p className="text-lg font-extrabold text-foreground tabular-nums leading-none">{streakDays}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5 leading-tight">连续学习天</p>
            </Card>

            {/* Mastered words */}
            <Card className="p-3 rounded-xl border-0 shadow-sm text-center" style={{ backgroundColor: "#F0FDF4" }}>
              <div className="flex justify-center mb-1.5">
                <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ backgroundColor: "#BBF7D0" }}>
                  <BookOpen className="w-4 h-4" style={{ color: "#16A34A" }} />
                </div>
              </div>
              <p className="text-lg font-extrabold text-foreground tabular-nums leading-none">{masteredWords.toLocaleString()}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5 leading-tight">已掌握词</p>
            </Card>

            {/* Today new words */}
            <Card className="p-3 rounded-xl border-0 shadow-sm text-center" style={{ backgroundColor: "#EEF2FF" }}>
              <div className="flex justify-center mb-1.5">
                <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ backgroundColor: "#C7D2FE" }}>
                  <Zap className="w-4 h-4 text-primary" />
                </div>
              </div>
              <p className="text-lg font-extrabold text-foreground tabular-nums leading-none">+{learningWords}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5 leading-tight">今日新词</p>
            </Card>
          </div>

          {/* Overall progress bar */}
          <Card className="p-4 rounded-xl border border-border shadow-sm">
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-foreground">{level.toUpperCase()} 进度</span>
                <span className="text-xs font-medium text-muted-foreground">
                  {masteredWords.toLocaleString()} / {levelTotal.toLocaleString()} 词
                </span>
              </div>
              <span className="text-sm font-extrabold text-primary tabular-nums">{progressPercent}%</span>
            </div>
            <div className="h-2.5 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${progressPercent}%`, background: "linear-gradient(90deg, #4F46E5, #7C3AED)" }}
              />
            </div>
            <p className="text-[11px] text-muted-foreground mt-2">
              还需掌握 {Math.max(levelTotal - masteredWords, 0).toLocaleString()} 词达到目标等级
            </p>
            {!loading && !error && (
              <p className="text-[11px] text-muted-foreground mt-1">
                复习中词汇 {reviewingWords.toLocaleString()}，学习中词汇 {learningWords.toLocaleString()}
              </p>
            )}
          </Card>
          {error && (
            <Card className="mt-3 p-3 rounded-xl border border-red-200 text-sm text-red-600 bg-red-50">
              {error}
            </Card>
          )}
        </section>

        {/* ── Section 2: Today's Tasks ── */}
        <section>
          <Card className="rounded-xl border border-border shadow-sm overflow-hidden">
            <div className="px-4 pt-4 pb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-primary" strokeWidth={2} />
                <h2 className="text-base font-semibold text-foreground">今日推荐</h2>
              </div>
            </div>

            <div className="p-4 space-y-3">
              {/* Review alert banner */}
              <div
                className="flex items-center justify-between px-3.5 py-3 rounded-xl"
                style={{ backgroundColor: "#FFFBEB", border: "1px solid #FDE68A" }}
              >
                <div className="flex items-center gap-2.5">
                  <RefreshCw className="w-4 h-4 shrink-0" style={{ color: "#D97706" }} />
                  <div>
                    <p className="text-sm font-semibold" style={{ color: "#92400E" }}>
                      {dueToday} 个单词需要复习
                    </p>
                    <p className="text-xs mt-0.5" style={{ color: "#B45309" }}>
                      趁热打铁，巩固记忆效果更好
                    </p>
                  </div>
                </div>
                <Link href="/review">
                  <Button
                    size="sm"
                    className="shrink-0 h-8 px-3 text-xs font-semibold rounded-lg"
                    style={{ backgroundColor: "#F59E0B", color: "#fff", boxShadow: "0 2px 8px rgba(245,158,11,0.35)" }}
                  >
                    去复习
                  </Button>
                </Link>
              </div>

              {/* Action cards */}
              <div className="grid grid-cols-2 gap-3">
                <Link href="/story/create">
                  <div
                    className="p-4 rounded-xl cursor-pointer transition-all hover:scale-[1.02] active:scale-[0.98] flex flex-col gap-3"
                    style={{ background: "linear-gradient(135deg, #4F46E5, #7C3AED)", boxShadow: "0 4px 16px rgba(79,70,229,0.3)" }}
                  >
                    <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                      <Sparkles className="w-5 h-5 text-white" strokeWidth={2} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white leading-tight">学新词</p>
                      <p className="text-[11px] text-white/70 mt-0.5">开始一篇新故事</p>
                    </div>
                  </div>
                </Link>

                <Link href="/story/create">
                  <div
                    className="p-4 rounded-xl border-2 cursor-pointer transition-all hover:scale-[1.02] active:scale-[0.98] flex flex-col gap-3"
                    style={{ borderColor: "#C7D2FE", backgroundColor: "#EEF2FF" }}
                  >
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ backgroundColor: "#C7D2FE" }}>
                      <span className="text-lg">✍️</span>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-primary leading-tight">自定义</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">创作你的故事</p>
                    </div>
                  </div>
                </Link>
              </div>
            </div>
          </Card>
        </section>

        {/* ── Section 3: Recent Stories ── */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-foreground">最近阅读</h2>
            <Link href="/story/create" className="flex items-center gap-0.5 text-sm text-primary font-medium">
              查看全部
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-2.5">
            {recentStories.slice(0, 3).map((story) => (
              <Link
                key={story.id}
                href="/story/read"
                onClick={() => setCurrentStoryId(story.id)}
              >
                <Card
                  className="flex items-center gap-3 p-3.5 rounded-xl border border-border shadow-sm cursor-pointer transition-all hover:shadow-md hover:border-primary/20 active:scale-[0.99]"
                >
                {/* Cover */}
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 text-2xl shadow-sm"
                  style={{ backgroundColor: "#EEF2FF" }}
                >
                  {story.theme ? "📘" : "📖"}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">{story.title}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[11px] text-muted-foreground">{story.theme || "通用"} · {story.level.toUpperCase()}</span>
                    <span className="w-1 h-1 rounded-full bg-border" />
                    <span className="text-[11px] text-muted-foreground">{formatTimeAgo(story.created_at)}</span>
                  </div>
                  <div className="flex items-center gap-1 mt-1.5">
                    <span
                      className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-md"
                      style={{ backgroundColor: "#EEF2FF", color: "#4F46E5" }}
                    >
                      <Zap className="w-2.5 h-2.5" />
                      {story.is_completed ? "已完成" : "进行中"}
                    </span>
                  </div>
                </div>

                {/* Star */}
                <button className="shrink-0 p-1">
                  <Star
                    className="w-4.5 h-4.5"
                    style={{ color: story.is_favorited ? "#F59E0B" : "#D1D5DB" }}
                    fill={story.is_favorited ? "#F59E0B" : "none"}
                    strokeWidth={1.8}
                  />
                </button>
                </Card>
              </Link>
            ))}
            {!loading && recentStories.length === 0 && (
              <Card className="p-4 rounded-xl border border-border text-sm text-muted-foreground">
                还没有阅读记录，先去创建第一篇故事吧。
              </Card>
            )}
          </div>
        </section>

        {/* ── Section 4: Ongoing Series ── */}
        {ongoingStory && (
        <section>
          <Card
            className="flex items-center gap-3 p-4 rounded-xl border-0 shadow-sm cursor-pointer transition-all hover:shadow-md active:scale-[0.99]"
            style={{ background: "linear-gradient(135deg, #F0FDF4, #DCFCE7)", border: "1px solid #BBF7D0" }}
          >
            <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" style={{ color: "#16A34A" }} strokeWidth={2} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wide" style={{ color: "#16A34A" }}>
                连载中
              </p>
              <p className="text-sm font-semibold text-foreground truncate mt-0.5">
                {ongoingStory.title}
              </p>
            </div>
            <Link href="/story/read" onClick={() => setCurrentStoryId(ongoingStory.id)}>
              <Button
                size="sm"
                className="shrink-0 h-8 px-3 text-xs font-semibold rounded-lg"
                style={{ backgroundColor: "#16A34A", color: "#fff", boxShadow: "0 2px 8px rgba(22,163,74,0.3)" }}
              >
                继续阅读
              </Button>
            </Link>
          </Card>
        </section>
        )}

      </main>

      {/* Fixed Bottom Nav */}
      <AppBottomNav active="home" />
    </div>
  )
}
