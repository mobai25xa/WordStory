"use client"

export { default } from "./settings-page-client"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { AppBottomNav } from "@/components/layout/app-bottom-nav"
import {
  User, BookOpen, Palette, Bell, Database,
  ChevronRight, LogOut, RefreshCw, Download, AlertTriangle,
} from "lucide-react"
import { cn } from "@/lib/utils"

const LEVELS = ["中考", "高考", "四级 CET-4", "六级 CET-6", "考研"] as const
const LENGTHS = ["短篇", "中篇", "长篇"] as const

function LegacySettingsPage() {
  const [level, setLevel] = useState<string>("四级 CET-4")
  const [dailyGoal, setDailyGoal] = useState(10)
  const [storyLength, setStoryLength] = useState<string>("中篇")
  const [newWordsPerStory, setNewWordsPerStory] = useState(6)
  const [dailyReminder, setDailyReminder] = useState(true)
  const [reviewReminder, setReviewReminder] = useState(true)
  const [reminderTime, setReminderTime] = useState("20:00")

  const selectedThemes = ["科幻", "奇幻", "旅行"]
  const storyStyle = "冒险刺激"

  return (
    <div className="min-h-screen bg-background font-sans">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-card/95 border-b border-border" style={{ backdropFilter: "blur(12px)" }}>
        <div className="max-w-2xl mx-auto px-5 h-14 flex items-center">
          <h1 className="text-lg font-bold text-foreground">设置</h1>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-5 pt-5 pb-32 space-y-5">

        {/* ── Section 1: Profile ── */}
        <section>
          <SectionLabel icon={User} label="个人信息" />
          <Card className="rounded-xl border border-border shadow-sm overflow-hidden">
            <div className="flex items-center gap-4 p-4">
              {/* Avatar */}
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center text-white text-xl font-bold shrink-0 shadow-sm"
                style={{ background: "linear-gradient(135deg, #4F46E5, #7C3AED)" }}
              >
                明
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-base font-bold text-foreground leading-tight">小明</p>
                <p className="text-sm text-muted-foreground mt-0.5 truncate">ming@example.com</p>
                <div className="flex items-center gap-1.5 mt-1.5">
                  <Badge className="text-[9px] px-1.5 py-0 rounded-full" style={{ backgroundColor: "#EEF2FF", color: "#4F46E5" }}>
                    四级 CET-4
                  </Badge>
                  <Badge className="text-[9px] px-1.5 py-0 rounded-full" style={{ backgroundColor: "#FFF7ED", color: "#EA580C" }}>
                    连续 12 天
                  </Badge>
                </div>
              </div>
              <Button variant="outline" size="sm" className="shrink-0 h-8 text-xs rounded-lg">
                编辑资料
              </Button>
            </div>
          </Card>
        </section>

        {/* ── Section 2: Learning settings ── */}
        <section>
          <SectionLabel icon={BookOpen} label="学习设置" />
          <Card className="rounded-xl border border-border shadow-sm divide-y divide-border">
            {/* Level select */}
            <div className="p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-semibold text-foreground">当前学习级别</p>
                <span className="text-xs text-muted-foreground">{level}</span>
              </div>
              <div className="flex gap-2 flex-wrap">
                {LEVELS.map((l) => (
                  <button
                    key={l}
                    onClick={() => setLevel(l)}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all",
                      level === l
                        ? "bg-primary text-primary-foreground border-primary shadow-sm"
                        : "bg-card text-muted-foreground border-border hover:border-primary/50"
                    )}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>

            {/* Daily new words */}
            <div className="p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-semibold text-foreground">每日新词目标</p>
                <span className="text-sm font-bold text-primary tabular-nums">{dailyGoal} 个/天</span>
              </div>
              <input
                type="range" min={5} max={20} step={1}
                value={dailyGoal}
                onChange={(e) => setDailyGoal(Number(e.target.value))}
                className="w-full accent-primary h-1.5 rounded-full cursor-pointer"
              />
              <div className="flex justify-between mt-1.5">
                <span className="text-[10px] text-muted-foreground">5 个</span>
                <span className="text-[10px] text-muted-foreground">20 个</span>
              </div>
            </div>

            {/* Story length */}
            <div className="p-4">
              <p className="text-sm font-semibold text-foreground mb-3">默认故事长度</p>
              <div className="flex gap-2">
                {LENGTHS.map((l) => (
                  <button
                    key={l}
                    onClick={() => setStoryLength(l)}
                    className={cn(
                      "flex-1 py-2 rounded-xl text-xs font-semibold border transition-all",
                      storyLength === l
                        ? "bg-primary text-primary-foreground border-primary shadow-sm"
                        : "bg-card text-muted-foreground border-border hover:border-primary/50"
                    )}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>

            {/* New words per story */}
            <div className="p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-semibold text-foreground">每篇新词数量</p>
                <span className="text-sm font-bold text-primary tabular-nums">{newWordsPerStory} 个</span>
              </div>
              <input
                type="range" min={3} max={10} step={1}
                value={newWordsPerStory}
                onChange={(e) => setNewWordsPerStory(Number(e.target.value))}
                className="w-full accent-primary h-1.5 rounded-full cursor-pointer"
              />
              <div className="flex justify-between mt-1.5">
                <span className="text-[10px] text-muted-foreground">3 个</span>
                <span className="text-[10px] text-muted-foreground">10 个</span>
              </div>
            </div>
          </Card>
        </section>

        {/* ── Section 3: Interests ── */}
        <section>
          <SectionLabel icon={Palette} label="兴趣主题" />
          <Card className="rounded-xl border border-border shadow-sm p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 space-y-3">
                <div>
                  <p className="text-xs text-muted-foreground mb-2">已选主题</p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedThemes.map((t) => (
                      <span key={t} className="text-[11px] font-semibold px-2.5 py-1 rounded-full" style={{ backgroundColor: "#EEF2FF", color: "#4F46E5" }}>
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1.5">故事风格</p>
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full" style={{ backgroundColor: "#FFF7ED", color: "#EA580C" }}>
                    {storyStyle}
                  </span>
                </div>
              </div>
              <button className="flex items-center gap-1 text-xs font-semibold text-primary shrink-0 mt-0.5">
                修改偏好
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </Card>
        </section>

        {/* ── Section 4: Notifications ── */}
        <section>
          <SectionLabel icon={Bell} label="提醒设置" />
          <Card className="rounded-xl border border-border shadow-sm divide-y divide-border">
            <div className="flex items-center justify-between p-4">
              <div>
                <p className="text-sm font-semibold text-foreground">每日学习提醒</p>
                <p className="text-xs text-muted-foreground mt-0.5">每天提醒你完成学习计划</p>
              </div>
              <div className="flex items-center gap-3">
                {dailyReminder && (
                  <input
                    type="time"
                    value={reminderTime}
                    onChange={(e) => setReminderTime(e.target.value)}
                    className="text-xs font-semibold text-primary bg-transparent border-0 outline-none cursor-pointer"
                  />
                )}
                <Switch
                  checked={dailyReminder}
                  onCheckedChange={setDailyReminder}
                  className="data-[state=checked]:bg-primary"
                />
              </div>
            </div>

            <div className="flex items-center justify-between p-4">
              <div>
                <p className="text-sm font-semibold text-foreground">复习到期提醒</p>
                <p className="text-xs text-muted-foreground mt-0.5">单词到期时发送提醒</p>
              </div>
              <Switch
                checked={reviewReminder}
                onCheckedChange={setReviewReminder}
                className="data-[state=checked]:bg-primary"
              />
            </div>
          </Card>
        </section>

        {/* ── Section 5: Data management ── */}
        <section>
          <SectionLabel icon={Database} label="数据管理" />
          <Card className="rounded-xl border border-border shadow-sm divide-y divide-border">
            <ActionRow
              icon={<RefreshCw className="w-4 h-4" style={{ color: "#4F46E5" }} />}
              iconBg="#EEF2FF"
              label="重新词汇摸底测试"
              desc="重新评估你的词汇量"
            />
            <ActionRow
              icon={<Download className="w-4 h-4" style={{ color: "#0369A1" }} />}
              iconBg="#E0F2FE"
              label="导出学习数据"
              desc="导出 CSV 格式的学习记录"
            />
            <div className="p-4">
              <button className="w-full flex items-center gap-3 group">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: "#FEE2E2" }}>
                  <AlertTriangle className="w-4 h-4" style={{ color: "#DC2626" }} />
                </div>
                <div className="flex-1 text-left">
                  <p className="text-sm font-semibold" style={{ color: "#DC2626" }}>重置学习进度</p>
                  <p className="text-xs text-muted-foreground mt-0.5">清除所有单词记录，不可恢复</p>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
              </button>
            </div>
          </Card>
        </section>

        {/* ── Section 6: Logout ── */}
        <section>
          <Button
            variant="outline"
            className="w-full h-11 rounded-xl font-semibold border-destructive/40 text-destructive hover:bg-destructive/5"
          >
            <LogOut className="w-4 h-4 mr-2" />
            退出登录
          </Button>
        </section>

        {/* Version */}
        <p className="text-center text-xs text-muted-foreground pb-2">WordStory v1.0.0</p>

      </main>

      <AppBottomNav active="settings" />
    </div>
  )
}

// ─── Helper sub-components ───────────────────────────────────────────────

function SectionLabel({ icon: Icon, label }: { icon: React.ElementType; label: string }) {
  return (
    <div className="flex items-center gap-1.5 mb-2 px-1">
      <Icon className="w-3.5 h-3.5 text-primary" strokeWidth={2} />
      <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{label}</span>
    </div>
  )
}

function ActionRow({
  icon,
  iconBg,
  label,
  desc,
}: {
  icon: React.ReactNode
  iconBg: string
  label: string
  desc: string
}) {
  return (
    <button className="w-full flex items-center gap-3 p-4 group">
      <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: iconBg }}>
        {icon}
      </div>
      <div className="flex-1 text-left">
        <p className="text-sm font-semibold text-foreground">{label}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
      </div>
      <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
    </button>
  )
}
