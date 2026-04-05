"use client"

export { default } from "./vocab-page-client"

import { useState, useMemo } from "react"
import { Search, ChevronDown, ChevronUp, Volume2, LayoutList, LayoutGrid, AlertTriangle, CheckCircle2, Clock, BookOpen } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"
import { AppBottomNav } from "@/components/layout/app-bottom-nav"

// ── Types ─────────────────────────────────────────────────────────────────────

type WordStatus = "mastered" | "learning" | "review" | "unknown"
type SortKey = "time" | "familiarity" | "alpha" | "urgency"

interface VocabWord {
  id: string
  word: string
  phonetic: string
  meaning: string
  status: WordStatus
  familiarity: number
  nextReview: string
  encounters: number
  correctCount: number
  lastStory: string
  addedDate: string
  urgent?: boolean
  meanings: string[]
  examples: string[]
}

// ── Mock data ─────────────────────────────────────────────────────────────────

const VOCAB_DATA: VocabWord[] = [
  {
    id: "1",
    word: "elaborate",
    phonetic: "/ɪˈlæbərət/",
    meaning: "精心制作的；详细阐述",
    status: "learning",
    familiarity: 45,
    nextReview: "明天",
    encounters: 3,
    correctCount: 2,
    lastStory: "The Time Traveler's Village",
    addedDate: "2024-01-15",
    meanings: ["adj. 精心制作的；复杂的", "v. 详细阐述；进一步说明"],
    examples: [
      "The village square was decorated with elaborate stone carvings.",
      "Could you elaborate on that point?",
    ],
  },
  {
    id: "2",
    word: "abandon",
    phonetic: "/əˈbændən/",
    meaning: "抛弃；放弃；遗弃",
    status: "mastered",
    familiarity: 92,
    nextReview: "15天后",
    encounters: 8,
    correctCount: 7,
    lastStory: "The Lost City",
    addedDate: "2024-01-08",
    meanings: ["v. 遗弃；放弃；中止"],
    examples: [
      "He could not abandon the villagers who had trusted him.",
      "They were forced to abandon the ship.",
    ],
  },
  {
    id: "3",
    word: "significant",
    phonetic: "/sɪɡˈnɪfɪkənt/",
    meaning: "重要的；显著的；有意义的",
    status: "review",
    familiarity: 70,
    nextReview: "今天",
    encounters: 5,
    correctCount: 3,
    lastStory: "A Robot's Dream",
    addedDate: "2024-01-12",
    urgent: true,
    meanings: ["adj. 重要的；显著的；有意义的；有统计学意义的"],
    examples: [
      "These were significant details that historians often overlooked.",
      "A significant number of people agreed.",
    ],
  },
  {
    id: "4",
    word: "perception",
    phonetic: "/pəˈsepʃn/",
    meaning: "感知；认识；看法",
    status: "unknown",
    familiarity: 0,
    nextReview: "—",
    encounters: 0,
    correctCount: 0,
    lastStory: "—",
    addedDate: "—",
    meanings: ["n. 感知；认识；洞察力；看法"],
    examples: ["Our perception of the world shapes our actions."],
  },
  {
    id: "5",
    word: "genuine",
    phonetic: "/ˈdʒenjuɪn/",
    meaning: "真正的；真诚的；真实的",
    status: "learning",
    familiarity: 58,
    nextReview: "后天",
    encounters: 4,
    correctCount: 3,
    lastStory: "The Time Traveler's Village",
    addedDate: "2024-01-15",
    meanings: ["adj. 真正的；真诚的；真实的；非伪造的"],
    examples: [
      "She was a genuine scientist who believed in facts.",
      "Her smile was genuine and warm.",
    ],
  },
  {
    id: "6",
    word: "inevitable",
    phonetic: "/ɪnˈevɪtəbl/",
    meaning: "不可避免的；必然发生的",
    status: "review",
    familiarity: 62,
    nextReview: "今天",
    encounters: 3,
    correctCount: 2,
    lastStory: "The Time Traveler's Village",
    addedDate: "2024-01-15",
    urgent: true,
    meanings: ["adj. 不可避免的；必然发生的；确定的"],
    examples: [
      "The clash between past and future seemed inevitable.",
      "Change is inevitable.",
    ],
  },
  {
    id: "7",
    word: "profound",
    phonetic: "/prəˈfaʊnd/",
    meaning: "深刻的；深远的；渊博的",
    status: "mastered",
    familiarity: 88,
    nextReview: "10天后",
    encounters: 6,
    correctCount: 6,
    lastStory: "The Secret Garden",
    addedDate: "2024-01-10",
    meanings: ["adj. 深刻的；深远的；渊博的；（感情）强烈的"],
    examples: [
      "Her visit had a profound effect on the entire village.",
      "He made a profound observation.",
    ],
  },
  {
    id: "8",
    word: "comprehensive",
    phonetic: "/ˌkɒmprɪˈhensɪv/",
    meaning: "全面的；综合的；广泛的",
    status: "learning",
    familiarity: 35,
    nextReview: "3天后",
    encounters: 2,
    correctCount: 1,
    lastStory: "The Time Traveler's Village",
    addedDate: "2024-01-15",
    meanings: ["adj. 全面的；综合的；广泛的；理解力强的"],
    examples: [
      "A comprehensive guide to the city.",
      "The report was comprehensive and detailed.",
    ],
  },
]

const LEVELS = ["中考", "高考", "四级", "六级", "考研"]

const STATUS_FILTERS: { key: WordStatus | "all"; label: string; count: number; color: string; bg: string }[] = [
  { key: "all",      label: "全部",   count: 4500, color: "#374151", bg: "#F3F4F6" },
  { key: "mastered", label: "已掌握", count: 1280, color: "#16A34A", bg: "#F0FDF4" },
  { key: "learning", label: "学习中", count: 340,  color: "#D97706", bg: "#FFFBEB" },
  { key: "review",   label: "待复习", count: 85,   color: "#2563EB", bg: "#EFF6FF" },
  { key: "unknown",  label: "未学",   count: 2795, color: "#6B7280", bg: "#F9FAFB" },
]

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: "time",       label: "按时间" },
  { key: "familiarity", label: "按熟练度" },
  { key: "alpha",      label: "按字母" },
  { key: "urgency",    label: "按遗忘紧急度" },
]

function statusConfig(status: WordStatus) {
  switch (status) {
    case "mastered": return { dot: "#16A34A", label: "已掌握", bg: "#F0FDF4", text: "#166534" }
    case "learning": return { dot: "#D97706", label: "学习中", bg: "#FFFBEB", text: "#92400E" }
    case "review":   return { dot: "#2563EB", label: "待复习", bg: "#EFF6FF", text: "#1E40AF" }
    case "unknown":  return { dot: "#9CA3AF", label: "未学",   bg: "#F9FAFB", text: "#6B7280" }
  }
}

// ── Word Row ──────────────────────────────────────────────────────────────────

function WordRow({ word, compact }: { word: VocabWord; compact: boolean }) {
  const [expanded, setExpanded] = useState(false)
  const cfg = statusConfig(word.status)
  const canExpand = word.status !== "unknown"

  function handleToggle() {
    if (canExpand) setExpanded((v) => !v)
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault()
      handleToggle()
    }
  }

  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-card shadow-sm overflow-hidden transition-all duration-200",
        word.urgent && "border-l-4"
      )}
      style={word.urgent ? { borderLeftColor: "#EF4444" } : {}}
    >
      {/* Main row — intentionally a <div> to avoid any nested <button> hydration errors */}
      <div
        aria-expanded={canExpand ? expanded : undefined}
        aria-label={canExpand ? `${word.word} — 点击展开详情` : undefined}
        role={canExpand ? "button" : undefined}
        tabIndex={canExpand ? 0 : undefined}
        onClick={handleToggle}
        onKeyDown={handleKeyDown}
        className={cn("w-full text-left", canExpand ? "cursor-pointer" : "cursor-default")}
      >
        <div className={cn("flex items-start gap-3 px-4", compact ? "py-3" : "py-4")}>
          {/* Status dot */}
          <div className="flex flex-col items-center gap-1 pt-0.5 shrink-0">
            <div className="w-2.5 h-2.5 rounded-full mt-0.5" style={{ backgroundColor: cfg.dot }} />
            {word.urgent && <AlertTriangle className="w-3 h-3 mt-0.5" style={{ color: "#EF4444" }} />}
          </div>

          {/* Word info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className="text-base font-bold text-foreground">{word.word}</span>
              <span className="text-xs text-muted-foreground">{word.phonetic}</span>
              {/* Audio icon rendered as a non-button interactive span to avoid nested buttons */}
              <span
                aria-label="播放发音"
                role="button"
                tabIndex={0}
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault()
                    e.stopPropagation()
                  }
                }}
                className="inline-flex w-5 h-5 rounded-full items-center justify-center hover:bg-muted transition-colors cursor-pointer"
              >
                <Volume2 className="w-3 h-3 text-muted-foreground" />
              </span>
            </div>
            <p className="text-sm text-muted-foreground mt-0.5 truncate">{word.meaning}</p>
            {!compact && word.status !== "unknown" && (
              <div className="flex items-center gap-3 mt-2 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <Progress value={word.familiarity} className="w-20 h-1.5" />
                  <span className="text-[11px] font-semibold" style={{ color: cfg.dot }}>
                    {word.familiarity}%
                  </span>
                </div>
                {word.urgent ? (
                  <span className="text-[11px] font-semibold" style={{ color: "#EF4444" }}>今天需要复习</span>
                ) : (
                  <span className="text-[11px] text-muted-foreground">下次复习: {word.nextReview}</span>
                )}
                <span className="text-[11px] text-muted-foreground">
                  遇到 {word.encounters} 次 · 正确 {word.correctCount} 次
                </span>
              </div>
            )}
          </div>

          {/* Right side */}
          <div className="flex flex-col items-end gap-1.5 shrink-0">
            <span
              className="text-[10px] font-bold px-2 py-0.5 rounded-full"
              style={{ backgroundColor: cfg.bg, color: cfg.text }}
            >
              {cfg.label}
            </span>
            {!compact && word.status !== "unknown" && (
              <span className="text-[10px] text-muted-foreground max-w-[80px] truncate text-right" title={word.lastStory}>
                {word.lastStory}
              </span>
            )}
            {canExpand && (
              <span className="text-muted-foreground/50">
                {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Expanded details */}
      {expanded && (
        <div className="border-t border-border px-4 py-4 space-y-3" style={{ backgroundColor: "#F9FAFB" }}>
          <div>
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">释义</p>
            {word.meanings.map((m, i) => (
              <p key={i} className="text-sm text-foreground">{m}</p>
            ))}
          </div>
          <div>
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">例句</p>
            {word.examples.map((ex, i) => (
              <div key={i} className="flex items-start gap-2 mb-1">
                <span className="mt-1.5 w-1 h-1 rounded-full bg-muted-foreground/40 shrink-0" />
                <p className="text-sm text-muted-foreground italic">{ex}</p>
              </div>
            ))}
          </div>
          <div>
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide mb-2">学习历史</p>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-1 px-2 py-1 rounded-lg" style={{ backgroundColor: "#EEF2FF" }}>
                <BookOpen className="w-3 h-3 text-primary" />
                <span className="text-[11px] text-primary">第一次学习: {word.addedDate}</span>
              </div>
              <div className="flex items-center gap-1 px-2 py-1 rounded-lg" style={{ backgroundColor: "#F0FDF4" }}>
                <CheckCircle2 className="w-3 h-3" style={{ color: "#16A34A" }} />
                <span className="text-[11px]" style={{ color: "#166534" }}>
                  正确率: {word.encounters > 0 ? Math.round((word.correctCount / word.encounters) * 100) : 0}%
                </span>
              </div>
              <div className="flex items-center gap-1 px-2 py-1 rounded-lg" style={{ backgroundColor: "#F9FAFB" }}>
                <Clock className="w-3 h-3 text-muted-foreground" />
                <span className="text-[11px] text-muted-foreground">下次: {word.nextReview}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export function LegacyVocabBookPage() {
  const [activeLevel, setActiveLevel] = useState("四级")
  const [activeStatus, setActiveStatus] = useState<WordStatus | "all">("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [sortKey, setSortKey] = useState<SortKey>("time")
  const [compact, setCompact] = useState(false)
  const [showSort, setShowSort] = useState(false)

  const filtered = useMemo(() => {
    let words = [...VOCAB_DATA]
    if (activeStatus !== "all") {
      words = words.filter((w) => w.status === activeStatus)
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase()
      words = words.filter((w) => w.word.toLowerCase().includes(q) || w.meaning.includes(q))
    }
    switch (sortKey) {
      case "alpha":      words.sort((a, b) => a.word.localeCompare(b.word)); break
      case "familiarity": words.sort((a, b) => b.familiarity - a.familiarity); break
      case "urgency":    words.sort((a, b) => (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0)); break
      default:           break
    }
    return words
  }, [activeStatus, searchQuery, sortKey])

  return (
    <div className="min-h-screen bg-background font-sans flex flex-col">
      {/* Sticky filter area */}
      <div className="sticky top-0 z-30 bg-background/95 border-b border-border" style={{ backdropFilter: "blur(12px)" }}>
        {/* Title row */}
        <div className="max-w-2xl mx-auto px-4 pt-4 pb-2 flex items-center justify-between">
          <h1 className="text-lg font-bold text-foreground">我的词汇本</h1>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCompact((v) => !v)}
              className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-muted transition-colors"
              title={compact ? "展开视图" : "紧凑视图"}
            >
              {compact
                ? <LayoutList className="w-4 h-4 text-muted-foreground" />
                : <LayoutGrid className="w-4 h-4 text-muted-foreground" />
              }
            </button>
          </div>
        </div>

        {/* Level tabs */}
        <div className="max-w-2xl mx-auto px-4 pb-2">
          <div className="flex gap-1 overflow-x-auto scrollbar-none pb-1">
            {LEVELS.map((level) => (
              <button
                key={level}
                onClick={() => setActiveLevel(level)}
                className={cn(
                  "shrink-0 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors",
                  activeLevel === level
                    ? "text-primary font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                )}
                style={activeLevel === level ? { borderBottom: "2px solid #4F46E5" } : { borderBottom: "2px solid transparent" }}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        {/* Status filter pills */}
        <div className="max-w-2xl mx-auto px-4 pb-3">
          <div className="flex gap-1.5 overflow-x-auto scrollbar-none pb-1">
            {STATUS_FILTERS.map((sf) => (
              <button
                key={sf.key}
                onClick={() => setActiveStatus(sf.key)}
                className={cn(
                  "shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors",
                  activeStatus === sf.key ? "border-transparent" : "border-border bg-card"
                )}
                style={activeStatus === sf.key
                  ? { backgroundColor: sf.bg, color: sf.color, border: `1.5px solid ${sf.color}40` }
                  : { color: "#6B7280" }
                }
              >
                {sf.label}
                <span
                  className="px-1 py-0.5 rounded-md text-[10px] tabular-nums"
                  style={{ backgroundColor: activeStatus === sf.key ? `${sf.color}20` : "#F3F4F6", color: activeStatus === sf.key ? sf.color : "#9CA3AF" }}
                >
                  {sf.count.toLocaleString()}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Search + sort row */}
        <div className="max-w-2xl mx-auto px-4 pb-3 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索单词..."
              className="pl-9 h-9 rounded-xl text-sm"
            />
          </div>
          <div className="relative">
            <div
              role="button"
              tabIndex={0}
              onClick={() => setShowSort((v) => !v)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setShowSort((v) => !v) } }}
              className="flex items-center gap-1.5 h-9 px-3 rounded-xl border border-border bg-card text-sm font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer select-none"
            >
              {SORT_OPTIONS.find((s) => s.key === sortKey)?.label}
              <ChevronDown className="w-3.5 h-3.5" />
            </div>
            {showSort && (
              <div className="absolute right-0 top-full mt-1 bg-card border border-border rounded-xl shadow-lg z-50 overflow-hidden min-w-[120px]">
                {SORT_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    onClick={() => { setSortKey(opt.key); setShowSort(false) }}
                    className={cn(
                      "w-full text-left px-4 py-2.5 text-sm hover:bg-muted transition-colors",
                      sortKey === opt.key ? "text-primary font-semibold" : "text-foreground"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Word list */}
      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-3 pb-24 space-y-2.5">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Search className="w-10 h-10 text-muted-foreground/40 mb-3" />
            <p className="text-sm text-muted-foreground">没有找到匹配的单词</p>
          </div>
        ) : (
          filtered.map((word) => (
            <WordRow key={word.id} word={word} compact={compact} />
          ))
        )}
        {filtered.length > 0 && (
          <p className="text-center text-xs text-muted-foreground py-4">
            显示 {filtered.length} 个单词
          </p>
        )}
      </main>

      <AppBottomNav active="vocab" />
    </div>
  )
}
