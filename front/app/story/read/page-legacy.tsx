"use client"
// Legacy mock page retained for reference.

export { default } from "./read-page-client"

/*
import { useState } from "react"
import { ArrowLeft, Star, MoreHorizontal, Volume2, ChevronDown, X, Globe, Headphones, CheckCircle2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"
import Link from "next/link"

// ── Types ────────────────────────────────────────────────────────────────────

type WordStatus = "new" | "review" | "none"
type WordRating = "unknown" | "fuzzy" | "known"

interface Word {
  id: string
  text: string
  status: WordStatus
  phonetic: string
  pos: string
  meaning: string
  synonyms: string
  storyExample: string
  extraExamples: string[]
  rating?: WordRating
}

// ── Word data ─────────────────────────────────────────────────────────────────

const WORD_DATA: Record<string, Word> = {
  genuine: {
    id: "genuine",
    text: "genuine",
    status: "new",
    phonetic: "/ˈdʒenjuɪn/",
    pos: "adj.",
    meaning: "真正的；真诚的；真实的",
    synonyms: "同义: real, authentic, true",
    storyExample: "He was a genuine scientist who believed in facts, not myths.",
    extraExamples: [
      "Her smile was genuine and warm.",
      "This is a genuine antique from the 17th century.",
    ],
    rating: undefined,
  },
  elaborate: {
    id: "elaborate",
    text: "elaborate",
    status: "new",
    phonetic: "/ɪˈlæbərət/",
    pos: "adj. / v.",
    meaning: "精心制作的；复杂的 | 详细阐述",
    synonyms: "同义: intricate, detailed, complex",
    storyExample: "The village square was decorated with elaborate stone carvings.",
    extraExamples: [
      "Could you elaborate on that point?",
      "The machine had an elaborate system of gears.",
    ],
    rating: undefined,
  },
  inevitable: {
    id: "inevitable",
    text: "inevitable",
    status: "new",
    phonetic: "/ɪnˈevɪtəbl/",
    pos: "adj.",
    meaning: "不可避免的；必然发生的",
    synonyms: "同义: unavoidable, certain, inescapable",
    storyExample: "The clash between past and future seemed inevitable.",
    extraExamples: [
      "Change is inevitable.",
      "The inevitable result was chaos.",
    ],
    rating: undefined,
  },
  profound: {
    id: "profound",
    text: "profound",
    status: "new",
    phonetic: "/prəˈfaʊnd/",
    pos: "adj.",
    meaning: "深刻的；深远的；渊博的",
    synonyms: "同义: deep, significant, insightful",
    storyExample: "Her visit had a profound effect on the entire village.",
    extraExamples: [
      "He made a profound observation.",
      "The silence was profound.",
    ],
    rating: undefined,
  },
  subtle: {
    id: "subtle",
    text: "subtle",
    status: "new",
    phonetic: "/ˈsʌtl/",
    pos: "adj.",
    meaning: "微妙的；细微的；不易察觉的",
    synonyms: "同义: delicate, understated, fine",
    storyExample: "There were subtle differences between their world and his.",
    extraExamples: [
      "A subtle hint of lavender filled the room.",
      "Her subtle expression gave nothing away.",
    ],
    rating: undefined,
  },
  perceive: {
    id: "perceive",
    text: "perceive",
    status: "new",
    phonetic: "/pəˈsiːv/",
    pos: "v.",
    meaning: "感知；察觉；理解；认为",
    synonyms: "同义: notice, detect, recognize",
    storyExample: "He could barely perceive the glowing markings on the ancient wall.",
    extraExamples: [
      "We perceive the world through our senses.",
      "How do you perceive this situation?",
    ],
    rating: undefined,
  },
  abandon: {
    id: "abandon",
    text: "abandon",
    status: "review",
    phonetic: "/əˈbændən/",
    pos: "v.",
    meaning: "抛弃；放弃；遗弃",
    synonyms: "同义: desert, forsake, leave behind",
    storyExample: "He could not abandon the villagers who had trusted him.",
    extraExamples: [
      "Don't abandon your dreams.",
      "They were forced to abandon the ship.",
    ],
    rating: undefined,
  },
  contribute: {
    id: "contribute",
    text: "contribute",
    status: "review",
    phonetic: "/kənˈtrɪbjuːt/",
    pos: "v.",
    meaning: "贡献；捐献；起作用",
    synonyms: "同义: add, donate, give",
    storyExample: "Every person in the village wanted to contribute to the solution.",
    extraExamples: [
      "Music can contribute to emotional well-being.",
      "She contributed ideas to the project.",
    ],
    rating: undefined,
  },
  significant: {
    id: "significant",
    text: "significant",
    status: "review",
    phonetic: "/sɪɡˈnɪfɪkənt/",
    pos: "adj.",
    meaning: "重要的；显著的；有意义的",
    synonyms: "同义: important, notable, meaningful",
    storyExample: "The discovery was significant enough to change everything.",
    extraExamples: [
      "A significant number of people agreed.",
      "This is a significant moment in history.",
    ],
    rating: undefined,
  },
  comprehensive: {
    id: "comprehensive",
    text: "comprehensive",
    status: "review",
    phonetic: "/ˌkɒmprɪˈhensɪv/",
    pos: "adj.",
    meaning: "全面的；综合的；广泛的",
    synonyms: "同义: thorough, complete, extensive",
    storyExample: "He needed a comprehensive plan to return to his own time.",
    extraExamples: [
      "A comprehensive guide to the city.",
      "The report was comprehensive and detailed.",
    ],
    rating: undefined,
  },
}

const NEW_WORDS = ["genuine", "elaborate", "inevitable", "profound", "subtle", "perceive"]
const REVIEW_WORDS = ["abandon", "contribute", "significant", "comprehensive"]
const ALL_TARGET_WORDS = [...NEW_WORDS, ...REVIEW_WORDS]

// ── Story segments ─────────────────────────────────────────────────────────────

type Segment = { type: "text"; content: string } | { type: "word"; id: string }

const STORY_SEGMENTS: Segment[] = [
  { type: "text", content: "Dr. Mei Lin stepped out of the shimmering portal and found herself in a village unlike anything she had ever seen. The cobblestone streets were lined with lanterns, and the air smelled of pine smoke and fresh bread. She was a " },
  { type: "word", id: "genuine" },
  { type: "text", content: " scientist, trained to observe without judgment, yet the sight before her made her breath catch.\n\n" },
  { type: "text", content: "The architecture was breathtaking — each doorway carved with " },
  { type: "word", id: "elaborate" },
  { type: "text", content: " patterns of dragons and phoenixes that seemed almost alive in the fading light. She ran her fingers along one wall and could just barely " },
  { type: "word", id: "perceive" },
  { type: "text", content: " the faint warmth embedded in the stone, as though the carvings held memory.\n\n" },
  { type: "text", content: "A confrontation with history, she knew, was " },
  { type: "word", id: "inevitable" },
  { type: "text", content: ". She had read about this era in volumes of scholarship — thick, " },
  { type: "word", id: "comprehensive" },
  { type: "text", content: " texts that lined the walls of her university office. But no book had prepared her for the weight of standing inside it.\n\n" },
  { type: "text", content: "The villagers gathered around her, their faces cautious but curious. An elder stepped forward, his eyes holding something " },
  { type: "word", id: "profound" },
  { type: "text", content: ". He spoke slowly, and though Mei Lin could not understand every word, his tone was unmistakably welcoming. She did not want to " },
  { type: "word", id: "abandon" },
  { type: "text", content: " the role she had been assigned, yet she felt a stronger pull — to stay, to listen, to " },
  { type: "word", id: "contribute" },
  { type: "text", content: " something real.\n\n" },
  { type: "text", content: "There were " },
  { type: "word", id: "subtle" },
  { type: "text", content: " clues everywhere: a wheel mechanism that matched no known design, a system of water channels almost too efficient for its time. These were " },
  { type: "word", id: "significant" },
  { type: "text", content: " details — the kind that historians often overlooked in favor of wars and dynasties. Mei Lin took out her notebook and began to write, knowing that what she recorded here could change everything." },
]

// ── Component ─────────────────────────────────────────────────────────────────

function StoryReadPageLegacy() {
  const [wordRatings, setWordRatings] = useState<Record<string, WordRating>>({})
  const [activeWord, setActiveWord] = useState<Word | null>(null)
  const [showExtraExamples, setShowExtraExamples] = useState(false)
  const [starred, setStarred] = useState(false)

  const ratedCount = Object.keys(wordRatings).length
  const totalWords = ALL_TARGET_WORDS.length
  const allRated = ratedCount === totalWords
  const readingProgress = Math.round((ratedCount / totalWords) * 100)

  function openWord(id: string) {
    setShowExtraExamples(false)
    setActiveWord(WORD_DATA[id])
  }

  function rateWord(rating: WordRating) {
    if (!activeWord) return
    setWordRatings((prev) => ({ ...prev, [activeWord.id]: rating }))
    setActiveWord(null)
  }

  return (
    <div className="min-h-screen bg-background font-sans flex flex-col">
      {/* ── Header ── */}
      <header className="sticky top-0 z-40 bg-card/95 border-b border-border" style={{ backdropFilter: "blur(12px)" }}>
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center gap-3">
          <Link href="/dashboard">
            <Button variant="ghost" size="icon" className="w-8 h-8 rounded-full shrink-0">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-foreground truncate leading-tight">
              The Time Traveler&apos;s Village
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              6 个新词 · 4 个复习词
            </p>
          </div>
          <button
            onClick={() => setStarred((s) => !s)}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-muted transition-colors"
          >
            <Star
              className="w-4.5 h-4.5"
              style={{ color: starred ? "#F59E0B" : "#9CA3AF" }}
              fill={starred ? "#F59E0B" : "none"}
              strokeWidth={1.8}
            />
          </button>
          <button className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-muted transition-colors">
            <MoreHorizontal className="w-4.5 h-4.5 text-muted-foreground" strokeWidth={1.8} />
          </button>
        </div>
        {/* Reading progress bar */}
        <div className="h-1 bg-muted">
          <div
            className="h-full transition-all duration-500"
            style={{ width: `${readingProgress}%`, background: "linear-gradient(90deg, #4F46E5, #7C3AED)" }}
          />
        </div>
      </header>

      {/* ── Scrollable reading area ── */}
      <main className="flex-1 max-w-2xl mx-auto w-full px-5 py-8 pb-[160px]">
        {/* Legend */}
        <div className="flex items-center gap-4 mb-6 pb-4 border-b border-border">
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-4 h-3.5 rounded-sm" style={{ backgroundColor: "#FEF3C7" }} />
            <span className="text-xs text-muted-foreground">新词</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-4 h-3.5 rounded-sm" style={{ backgroundColor: "#DBEAFE" }} />
            <span className="text-xs text-muted-foreground">复习词</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" style={{ color: "#16A34A" }} />
            <span className="text-xs text-muted-foreground">已评分</span>
          </div>
        </div>

        {/* Story text */}
        <article
          className="text-base leading-[1.9] text-foreground"
          style={{ fontFamily: "Georgia, 'Times New Roman', serif", fontSize: "17px" }}
        >
          {STORY_SEGMENTS.map((seg, i) => {
            if (seg.type === "text") {
              return (
                <span key={i}>
                  {seg.content.split("\n\n").map((para, pi, arr) => (
                    <span key={pi}>
                      {para}
                      {pi < arr.length - 1 && (
                        <><br /><br /></>
                      )}
                    </span>
                  ))}
                </span>
              )
            }
            const word = WORD_DATA[seg.id]
            const isRated = !!wordRatings[seg.id]
            const isNew = word.status === "new"
            return (
              <button
                key={i}
                onClick={() => openWord(seg.id)}
                className={cn(
                  "relative inline rounded-sm px-0.5 transition-all cursor-pointer font-medium underline decoration-dotted decoration-1 underline-offset-2",
                  isRated && "opacity-60"
                )}
                style={{
                  backgroundColor: isNew ? "#FEF3C7" : "#DBEAFE",
                  textDecorationColor: isNew ? "#D97706" : "#3B82F6",
                }}
              >
                {word.text}
                {isRated && (
                  <CheckCircle2
                    className="absolute -top-2 -right-1.5 w-3 h-3"
                    style={{ color: "#16A34A" }}
                    fill="#16A34A"
                  />
                )}
              </button>
            )
          })}
        </article>
      </main>

      {/* ── Fixed bottom area ── */}
      <div
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-border bg-card/95"
        style={{ backdropFilter: "blur(16px)" }}
      >
        <div className="max-w-2xl mx-auto px-4 pt-3 pb-5">
          {/* Word progress tracker */}
          <div className="flex items-center gap-1.5 justify-center mb-3">
            {ALL_TARGET_WORDS.map((wordId, idx) => {
              const word = WORD_DATA[wordId]
              const rated = wordRatings[wordId]
              const isNew = word.status === "new"
              return (
                <button
                  key={wordId}
                  onClick={() => openWord(wordId)}
                  title={wordId}
                  className={cn(
                    "transition-all duration-200 rounded-full flex items-center justify-center",
                    rated
                      ? "w-6 h-6 shadow-sm"
                      : "w-5 h-5 border-2"
                  )}
                  style={{
                    backgroundColor: rated
                      ? (wordRatings[wordId] === "known" ? "#16A34A" : wordRatings[wordId] === "fuzzy" ? "#D97706" : "#EF4444")
                      : "transparent",
                    borderColor: rated ? "transparent" : isNew ? "#D97706" : "#3B82F6",
                  }}
                >
                  {rated ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-white" strokeWidth={2.5} />
                  ) : (
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: isNew ? "#D97706" : "#3B82F6", opacity: 0.5 }}
                    />
                  )}
                </button>
              )
            })}
            <span className="ml-1 text-xs text-muted-foreground tabular-nums">
              {ratedCount}/{totalWords}
            </span>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="flex-1 h-9 text-xs rounded-lg gap-1.5">
              <Globe className="w-3.5 h-3.5" />
              全文翻译
            </Button>
            <Button variant="outline" size="sm" className="flex-1 h-9 text-xs rounded-lg gap-1.5">
              <Headphones className="w-3.5 h-3.5" />
              听故事
            </Button>
            <Link href="/story/quiz" className="flex-1">
              <Button
                size="sm"
                className="w-full h-9 text-xs rounded-lg font-semibold gap-1.5"
                disabled={!allRated}
                style={allRated ? { background: "linear-gradient(90deg,#4F46E5,#7C3AED)", boxShadow: "0 4px 12px rgba(79,70,229,0.35)" } : {}}
              >
                完成阅读
                <span className="text-[10px] opacity-80">→</span>
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* ── Word detail drawer overlay ── */}
      {activeWord && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-40 bg-black/40"
            style={{ backdropFilter: "blur(2px)" }}
            onClick={() => setActiveWord(null)}
          />

          {/* Slide-up sheet */}
          <div
            className="fixed bottom-0 left-0 right-0 z-50 rounded-t-3xl bg-card shadow-2xl"
            style={{ maxHeight: "85vh", overflowY: "auto", animation: "slideUp 0.25s cubic-bezier(0.32,0.72,0,1)" }}
          >
            {/* Drag handle */}
            <div className="flex justify-center pt-3 pb-1">
              <div className="w-10 h-1 rounded-full bg-border" />
            </div>

            <div className="px-5 pb-6">
              {/* Word header */}
              <div className="flex items-start justify-between mb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h2 className="text-3xl font-bold text-foreground">{activeWord.text}</h2>
                    <Badge
                      className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                      style={activeWord.status === "new"
                        ? { backgroundColor: "#FEF3C7", color: "#92400E", border: "1px solid #FDE68A" }
                        : { backgroundColor: "#DBEAFE", color: "#1E40AF", border: "1px solid #BFDBFE" }
                      }
                    >
                      {activeWord.status === "new" ? "新词" : "复习"}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">{activeWord.phonetic}</span>
                    <button className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-muted transition-colors">
                      <Volume2 className="w-3.5 h-3.5 text-primary" strokeWidth={2} />
                    </button>
                  </div>
                </div>
                <button
                  onClick={() => setActiveWord(null)}
                  className="w-8 h-8 rounded-full flex items-center justify-center bg-muted hover:bg-border transition-colors"
                >
                  <X className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>

              {/* Meaning */}
              <div className="mb-4 p-3.5 rounded-xl" style={{ backgroundColor: "#F9FAFB" }}>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">{activeWord.pos}</p>
                <p className="text-base font-semibold text-foreground">{activeWord.meaning}</p>
                <p className="text-xs text-muted-foreground mt-1">{activeWord.synonyms}</p>
              </div>

              {/* Story context */}
              <div className="mb-4 p-3.5 rounded-xl border-l-4" style={{ backgroundColor: "#EEF2FF", borderLeftColor: "#4F46E5" }}>
                <p className="text-xs font-semibold text-primary mb-1.5">原文语境</p>
                <p className="text-sm text-foreground leading-relaxed italic">
                  &ldquo;
                  {activeWord.storyExample.split(activeWord.text).map((part, idx, arr) => (
                    <span key={idx}>
                      {part}
                      {idx < arr.length - 1 && (
                        <span className="not-italic font-bold" style={{ color: "#4F46E5" }}>{activeWord.text}</span>
                      )}
                    </span>
                  ))}
                  &rdquo;
                </p>
              </div>

              {/* More examples */}
              <button
                onClick={() => setShowExtraExamples((v) => !v)}
                className="flex items-center gap-1.5 text-sm text-primary font-medium mb-3 hover:underline"
              >
                <ChevronDown
                  className={cn("w-4 h-4 transition-transform", showExtraExamples && "rotate-180")}
                />
                更多例句
              </button>

              {showExtraExamples && (
                <div className="mb-4 space-y-2">
                  {activeWord.extraExamples.map((ex, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <span className="mt-1 w-1.5 h-1.5 rounded-full bg-primary/40 shrink-0" />
                      <span>{ex}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Rating buttons */}
              <div className="border-t border-border pt-4">
                <p className="text-xs text-muted-foreground text-center mb-3">这个词你认识吗？</p>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => rateWord("unknown")}
                    className="flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border-2 transition-all hover:scale-[1.03] active:scale-[0.97]"
                    style={{ borderColor: wordRatings[activeWord.id] === "unknown" ? "#EF4444" : "#E5E7EB", backgroundColor: wordRatings[activeWord.id] === "unknown" ? "#FEF2F2" : "transparent" }}
                  >
                    <span className="text-xl">😰</span>
                    <span className="text-xs font-semibold" style={{ color: "#EF4444" }}>不认识</span>
                  </button>
                  <button
                    onClick={() => rateWord("fuzzy")}
                    className="flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border-2 transition-all hover:scale-[1.03] active:scale-[0.97]"
                    style={{ borderColor: wordRatings[activeWord.id] === "fuzzy" ? "#D97706" : "#E5E7EB", backgroundColor: wordRatings[activeWord.id] === "fuzzy" ? "#FFFBEB" : "transparent" }}
                  >
                    <span className="text-xl">🤔</span>
                    <span className="text-xs font-semibold" style={{ color: "#D97706" }}>有点模糊</span>
                  </button>
                  <button
                    onClick={() => rateWord("known")}
                    className="flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border-2 transition-all hover:scale-[1.03] active:scale-[0.97]"
                    style={{ borderColor: wordRatings[activeWord.id] === "known" ? "#16A34A" : "#E5E7EB", backgroundColor: wordRatings[activeWord.id] === "known" ? "#F0FDF4" : "transparent" }}
                  >
                    <span className="text-xl">😊</span>
                    <span className="text-xs font-semibold" style={{ color: "#16A34A" }}>认识</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      <style>{`
        @keyframes slideUp {
          from { transform: translateY(100%); }
          to   { transform: translateY(0); }
        }
      `}</style>
    </div>
  )
}
*/
