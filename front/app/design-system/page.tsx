import { ColorPalette } from "@/components/design-system/color-palette"
import { TypographyScale } from "@/components/design-system/typography-scale"
import { ButtonStyles } from "@/components/design-system/button-styles"
import { CardComponents } from "@/components/design-system/card-components"
import { BadgeStyles } from "@/components/design-system/badge-styles"
import { ProgressBars } from "@/components/design-system/progress-bars"
import { BottomNav } from "@/components/design-system/bottom-nav"
import { BookOpen, Sparkles, ArrowLeft } from "lucide-react"
import Link from "next/link"

const sections = [
  { id: "colors", label: "色彩" },
  { id: "typography", label: "字体" },
  { id: "buttons", label: "按钮" },
  { id: "cards", label: "卡片" },
  { id: "badges", label: "标签" },
  { id: "progress", label: "进度" },
  { id: "navigation", label: "导航" },
]

export default function DesignSystemPage() {
  return (
    <div className="min-h-screen bg-background font-sans">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-card/80 backdrop-blur-md border-b border-border">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-muted transition-colors text-muted-foreground"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shadow-sm shadow-primary/30">
              <BookOpen className="w-5 h-5 text-white" strokeWidth={2.5} />
            </div>
            <div>
              <h1 className="text-base font-bold text-foreground leading-none">WordStory</h1>
              <p className="text-[10px] text-muted-foreground mt-0.5">Design System v1.0</p>
            </div>
          </div>
          <span className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground bg-muted px-3 py-1.5 rounded-full border border-border">
            <Sparkles className="w-3 h-3 text-amber-500" />
            AI驱动的英语词汇学习
          </span>
        </div>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 pb-3 flex gap-1.5 overflow-x-auto scrollbar-none">
          {sections.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="shrink-0 text-xs font-medium px-3 py-1.5 rounded-full bg-muted/60 text-muted-foreground border border-border hover:bg-primary/10 hover:text-primary hover:border-primary/30 transition-colors"
            >
              {s.label}
            </a>
          ))}
        </div>
      </header>

      {/* Hero */}
      <div className="bg-card border-b border-border">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 bg-primary/10 text-primary text-xs font-semibold px-3 py-1.5 rounded-full border border-primary/20 mb-4">
                <Sparkles className="w-3.5 h-3.5" />
                设计系统预览 Design System Preview
              </div>
              <h2 className="text-4xl sm:text-5xl font-bold text-foreground tracking-tight text-balance">
                WordStory
              </h2>
              <p className="text-lg text-muted-foreground mt-2 text-balance">
                通过AI故事学英语 · Learn English Through AI Stories
              </p>
            </div>
            <div className="flex gap-4 shrink-0">
              <div className="text-center">
                <p className="text-2xl font-bold text-primary">7</p>
                <p className="text-xs text-muted-foreground">组件</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-accent">3</p>
                <p className="text-xs text-muted-foreground">色系</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-emerald-500">4</p>
                <p className="text-xs text-muted-foreground">词汇状态</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main content */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-16">
        <div id="colors"><ColorPalette /></div>
        <div id="typography"><TypographyScale /></div>
        <div id="buttons"><ButtonStyles /></div>
        <div id="cards"><CardComponents /></div>
        <div id="badges"><BadgeStyles /></div>
        <div id="progress"><ProgressBars /></div>
        <div id="navigation"><BottomNav /></div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-card mt-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
              <BookOpen className="w-4 h-4 text-white" strokeWidth={2.5} />
            </div>
            <p className="text-sm font-semibold text-foreground">WordStory</p>
          </div>
          <p className="text-xs text-muted-foreground text-center">
            设计系统 v1.0 · 主色调 Indigo #4F46E5 · 辅助色 Amber #F59E0B · 字体 Inter
          </p>
          <div className="flex gap-3">
            <span className="w-3 h-3 rounded-full bg-primary" />
            <span className="w-3 h-3 rounded-full bg-accent" />
            <span className="w-3 h-3 rounded-full bg-emerald-500" />
          </div>
        </div>
      </footer>
    </div>
  )
}
