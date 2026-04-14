"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowLeft, Languages, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { ApiError, getAuthToken } from "@/lib/api/client"
import { getCurrentStoryId, setCurrentStoryId } from "@/lib/app-state"
import { generateStory, getStoryDetail, type StoryDetailResponse } from "@/lib/api/stories"
import { cn } from "@/lib/utils"

const LENGTHS = [
  { id: "short", label: "短篇", sub: "200词" },
  { id: "medium", label: "中篇", sub: "400词" },
  { id: "long", label: "长篇", sub: "600词" },
] as const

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

export default function ContinuePageClient() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const searchStoryId = searchParams.get("storyId")
  const [baseStoryId, setBaseStoryId] = useState<string | null>(null)
  const [baseStory, setBaseStory] = useState<StoryDetailResponse | null>(null)
  const [length, setLength] = useState<(typeof LENGTHS)[number]["id"]>("medium")
  const [includeTranslation, setIncludeTranslation] = useState(true)
  const [description, setDescription] = useState("")
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true

    async function loadBaseStory() {
      setLoading(true)
      setError(null)

      const resolvedStoryId = resolveStoryId(searchStoryId)
      setBaseStoryId(resolvedStoryId)
      if (!resolvedStoryId) {
        if (mounted) {
          setBaseStory(null)
          setError("未找到当前故事，请先进入一个已有故事再续写。")
          setLoading(false)
        }
        return
      }

      const token = getAuthToken()
      if (!token) {
        if (mounted) {
          setBaseStory(null)
          setError("登录状态已失效，请重新登录后再续写故事。")
          setLoading(false)
        }
        return
      }

      try {
        const response = await getStoryDetail(resolvedStoryId, token)
        if (!mounted) return
        setBaseStory(response)
        setLength("medium")
        setIncludeTranslation(true)
        setDescription("")
        setActionError(null)
      } catch (err) {
        if (!mounted) return
        const message = err instanceof ApiError ? err.message : "加载当前故事失败，请稍后重试。"
        setBaseStory(null)
        setError(message)
      } finally {
        if (mounted) setLoading(false)
      }
    }

    void loadBaseStory()
    return () => {
      mounted = false
    }
  }, [searchStoryId])

  async function handleGenerateNextChapter() {
    if (!baseStory) {
      setActionError("缺少当前故事，无法继续生成。")
      return
    }

    const token = getAuthToken()
    if (!token) {
      setActionError("登录状态已失效，请重新登录后再续写故事。")
      return
    }

    setGenerating(true)
    setActionError(null)
    try {
      const nextStory = await generateStory(
        {
          theme: baseStory.theme ?? undefined,
          custom_prompt: description.trim() || undefined,
          story_length: length,
          new_word_count: Math.max(baseStory.new_word_count, 1),
          include_review: true,
          include_translation: includeTranslation,
          continue_from_story_id: baseStory.id,
        },
        token,
      )
      setCurrentStoryId(nextStory.id)
      router.push(`/story/read?storyId=${encodeURIComponent(nextStory.id)}`)
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "续写下一章失败，请稍后重试。"
      setActionError(message)
    } finally {
      setGenerating(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background font-sans flex items-center justify-center">
        <div className="text-sm text-muted-foreground">正在加载续写上下文...</div>
      </div>
    )
  }

  if (error || !baseStory) {
    return (
      <div className="min-h-screen bg-background font-sans flex items-center justify-center px-5">
        <Card className="w-full max-w-lg p-6 rounded-2xl border border-border shadow-sm space-y-4">
          <div className="space-y-2">
            <h1 className="text-lg font-semibold text-foreground">暂时无法继续这个故事</h1>
            <p className="text-sm text-muted-foreground">{error ?? "当前故事不可用。"}</p>
          </div>
          <Link href={buildReadHref(baseStoryId)}>
            <Button className="w-full rounded-xl">返回阅读页</Button>
          </Link>
        </Card>
      </div>
    )
  }

  const nextChapterNumber = (baseStory.chapter_number ?? 1) + 1

  return (
    <div className="min-h-screen bg-background font-sans">
      <header className="sticky top-0 z-40 bg-card/95 border-b border-border" style={{ backdropFilter: "blur(12px)" }}>
        <div className="max-w-2xl mx-auto flex items-center gap-3 px-5 h-14">
          <Link href={buildReadHref(baseStory.id)}>
            <Button variant="ghost" size="icon" className="w-9 h-9 rounded-full">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div className="min-w-0">
            <h1 className="text-sm font-semibold text-foreground">续写下一章</h1>
            <p className="text-xs text-muted-foreground mt-0.5">基于当前故事继续生成新章节</p>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-5 py-6 pb-28 space-y-5">
        <Card className="p-5 rounded-2xl border border-border shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">当前章节</p>
              <h2 className="text-lg font-semibold text-foreground truncate mt-1">{baseStory.title}</h2>
              <p className="text-sm text-muted-foreground mt-1">
                {baseStory.chapter_number ? `第 ${baseStory.chapter_number} 章` : "当前将作为第 1 章"}
                {baseStory.theme ? ` · ${baseStory.theme}` : ""}
              </p>
            </div>
            <div className="rounded-2xl px-4 py-3" style={{ backgroundColor: "#EEF2FF" }}>
              <p className="text-xs text-primary/70">下一章</p>
              <p className="text-xl font-bold text-primary mt-1">{nextChapterNumber}</p>
            </div>
          </div>
        </Card>

        <Card className="p-5 rounded-2xl border border-border shadow-sm space-y-5">
          <div>
            <p className="text-sm font-semibold text-foreground mb-3">章节长度</p>
            <div className="grid grid-cols-3 gap-2">
              {LENGTHS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLength(item.id)}
                  className={cn(
                    "rounded-xl border-2 py-3 transition-colors",
                    length === item.id ? "border-primary bg-primary/5" : "border-border bg-background",
                  )}
                >
                  <p className={cn("text-sm font-semibold", length === item.id ? "text-primary" : "text-foreground")}>
                    {item.label}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-1">{item.sub}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-start justify-between gap-3">
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">同时生成中文译文</p>
              <p className="text-xs text-muted-foreground mt-1">便于续写后直接在阅读页对照查看</p>
            </div>
            <Switch checked={includeTranslation} onCheckedChange={setIncludeTranslation} />
          </div>

          <div>
            <p className="text-sm font-semibold text-foreground mb-3">额外要求</p>
            <Textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="例如：这一章增加一次冲突转折，并让主角自然使用几个更难的新词。"
              className="min-h-[120px] rounded-2xl"
              maxLength={280}
            />
            <p className="text-xs text-muted-foreground text-right mt-2">{description.length}/280</p>
          </div>
        </Card>

        {actionError ? (
          <Card className="p-4 rounded-2xl border border-red-200 bg-red-50 text-sm text-red-600">
            {actionError}
          </Card>
        ) : null}
      </main>

      <div
        className="fixed bottom-0 left-0 right-0 border-t border-border bg-card/95"
        style={{ backdropFilter: "blur(12px)" }}
      >
        <div className="max-w-2xl mx-auto px-5 py-4">
          <Button
            onClick={handleGenerateNextChapter}
            disabled={generating}
            className="w-full h-12 rounded-xl text-base font-bold"
          >
            {generating ? (
              "续写中..."
            ) : (
              <>
                <Sparkles className="w-5 h-5 mr-2" />
                生成第 {nextChapterNumber} 章
              </>
            )}
          </Button>
          <p className="text-xs text-muted-foreground text-center mt-2">
            {includeTranslation ? "将同时生成英文正文与中文译文" : "仅生成英文正文"}
          </p>
        </div>
      </div>
    </div>
  )
}
