"use client"

import { useState } from "react"
import { Home, BookOpen, GraduationCap, BarChart2, Settings } from "lucide-react"
import { cn } from "@/lib/utils"

const tabs = [
  { id: "home", zh: "首页", en: "Home", icon: Home },
  { id: "read", zh: "阅读", en: "Read", icon: BookOpen },
  { id: "vocab", zh: "词汇", en: "Vocab", icon: GraduationCap },
  { id: "stats", zh: "统计", en: "Stats", icon: BarChart2 },
  { id: "settings", zh: "设置", en: "Settings", icon: Settings },
]

export function BottomNav() {
  const [active, setActive] = useState("home")

  return (
    <section>
      <h2 className="text-xl font-semibold text-foreground mb-5">底部导航栏 Bottom Navigation</h2>
      <div className="space-y-4">
        {/* Mobile frame preview */}
        <div className="flex justify-center">
          <div className="w-80 rounded-3xl border-4 border-gray-200 bg-background shadow-xl overflow-hidden">
            {/* Mock screen content */}
            <div className="h-56 bg-gradient-to-b from-primary/10 to-background p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">早上好 👋</p>
                  <p className="text-base font-bold text-foreground mt-0.5">继续你的学习旅程</p>
                </div>
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                  <span className="text-primary font-bold text-sm">W</span>
                </div>
              </div>
              <div className="bg-card rounded-xl p-4 border border-border shadow-sm">
                <p className="text-xs text-muted-foreground mb-1">今日进度</p>
                <div className="flex items-center gap-3">
                  <div className="flex-1 bg-muted rounded-full h-2">
                    <div className="bg-primary h-2 rounded-full w-[70%]" />
                  </div>
                  <span className="text-sm font-bold text-primary">70%</span>
                </div>
              </div>
            </div>
            {/* Bottom nav bar */}
            <nav className="flex items-stretch h-16 bg-card border-t border-border px-2">
              {tabs.map((tab) => {
                const Icon = tab.icon
                const isActive = active === tab.id
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActive(tab.id)}
                    className={cn(
                      "flex-1 flex flex-col items-center justify-center gap-1 relative transition-all",
                      isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {isActive && (
                      <span className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-primary" />
                    )}
                    <Icon className={cn("w-5 h-5 transition-transform", isActive && "scale-110")} strokeWidth={isActive ? 2.5 : 1.8} />
                    <span className={cn("text-[10px] font-medium leading-none", isActive && "font-semibold")}>{tab.zh}</span>
                  </button>
                )
              })}
            </nav>
          </div>
        </div>

        {/* Full-width desktop nav bar */}
        <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-muted/30">
            <p className="text-xs font-mono font-medium text-muted-foreground">桌面端宽屏导航栏（可交互）</p>
          </div>
          <nav className="flex items-stretch h-16 px-4 gap-1">
            {tabs.map((tab) => {
              const Icon = tab.icon
              const isActive = active === tab.id
              return (
                <button
                  key={tab.id}
                  onClick={() => setActive(tab.id)}
                  className={cn(
                    "flex-1 flex flex-col items-center justify-center gap-1.5 rounded-xl transition-all py-2 relative",
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Icon className={cn("w-5 h-5", isActive && "scale-110 transition-transform")} strokeWidth={isActive ? 2.5 : 1.8} />
                  <span className="text-xs font-medium leading-none">{tab.zh}</span>
                  <span className="text-[9px] leading-none text-current opacity-60">{tab.en}</span>
                </button>
              )
            })}
          </nav>
        </div>

        {/* State description */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-card rounded-xl border border-border shadow-sm p-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">激活状态</p>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex flex-col items-center justify-center gap-1">
                <Home className="w-4 h-4 text-primary" strokeWidth={2.5} />
                <span className="text-[8px] text-primary font-semibold">首页</span>
              </div>
              <div className="text-xs text-muted-foreground leading-relaxed">
                背景 primary/10 · 图标色 primary · 字体 semibold
              </div>
            </div>
          </div>
          <div className="bg-card rounded-xl border border-border shadow-sm p-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">默认状态</p>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl flex flex-col items-center justify-center gap-1">
                <BookOpen className="w-4 h-4 text-muted-foreground" strokeWidth={1.8} />
                <span className="text-[8px] text-muted-foreground font-medium">阅读</span>
              </div>
              <div className="text-xs text-muted-foreground leading-relaxed">
                无背景 · 图标色 muted-foreground · 字体 medium
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
