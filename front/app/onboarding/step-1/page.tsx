"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { CheckCircle2, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { StepIndicator } from "@/components/onboarding/step-indicator"
import { updatePreferences } from "@/lib/api/users"
import { ApiError, getAuthToken } from "@/lib/api/client"
import { updateOnboardingState } from "@/lib/app-state"

const goals = [
  {
    id: "zhongkao",
    icon: "📗",
    name: "中考",
    count: "~1,600词",
    level: "初中水平",
    color: "#22C55E",
    bgColor: "#F0FDF4",
    borderColor: "#86EFAC",
  },
  {
    id: "gaokao",
    icon: "📘",
    name: "高考",
    count: "~3,500词",
    level: "高中水平",
    color: "#3B82F6",
    bgColor: "#EFF6FF",
    borderColor: "#93C5FD",
  },
  {
    id: "cet4",
    icon: "📙",
    name: "四级 CET-4",
    count: "~4,500词",
    level: "大学基础",
    color: "#F59E0B",
    bgColor: "#FFFBEB",
    borderColor: "#FCD34D",
  },
  {
    id: "cet6",
    icon: "📕",
    name: "六级 CET-6",
    count: "~6,000词",
    level: "大学进阶",
    color: "#EF4444",
    bgColor: "#FEF2F2",
    borderColor: "#FCA5A5",
  },
  {
    id: "kaoyan",
    icon: "📓",
    name: "考研",
    count: "~7,000词",
    level: "研究生入学",
    color: "#8B5CF6",
    bgColor: "#F5F3FF",
    borderColor: "#C4B5FD",
  },
]

export default function OnboardingStep1Page() {
  const router = useRouter()
  const [selected, setSelected] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleNext() {
    if (!selected) return
    setSubmitting(true)
    setError(null)

    try {
      const token = getAuthToken()
      if (token) {
        await updatePreferences({ current_level: selected as never }, token)
      }
      updateOnboardingState({ level: selected as never })
      router.push("/onboarding/step-2")
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "保存学习等级失败，请重试"
      setError(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-background font-sans flex flex-col">
      {/* Top bar */}
      <header className="px-5 pt-safe-top pt-6 pb-4">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <StepIndicator currentStep={1} totalSteps={3} />
          <Link
            href="/onboarding/step-2"
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            跳过
          </Link>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 px-5 pb-6 max-w-lg mx-auto w-full">
        {/* Title */}
        <div className="mb-8 mt-4">
          <h1 className="text-2xl font-bold text-foreground leading-snug text-balance">
            你当前的学习目标是？
          </h1>
          <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
            选择目标后，WordStory 将为你定制专属词汇学习计划
          </p>
        </div>

        {/* Goal cards grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {goals.map((goal) => {
            const isSelected = selected === goal.id
            return (
              <button
                key={goal.id}
                onClick={() => setSelected(goal.id)}
                className="relative text-left rounded-xl border-2 p-4 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                style={{
                  borderColor: isSelected ? "#4F46E5" : "#E5E7EB",
                  backgroundColor: isSelected ? "#EEF2FF" : "#FFFFFF",
                  boxShadow: isSelected
                    ? "0 0 0 3px rgba(79,70,229,0.12), 0 4px 12px rgba(79,70,229,0.15)"
                    : "0 1px 3px rgba(0,0,0,0.06)",
                  transform: isSelected ? "scale(1.02)" : "scale(1)",
                }}
              >
                {/* Checkmark badge */}
                {isSelected && (
                  <div className="absolute top-2.5 right-2.5">
                    <CheckCircle2 className="w-4.5 h-4.5 text-primary fill-primary/10" style={{ width: 18, height: 18 }} />
                  </div>
                )}

                {/* Icon bubble */}
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-xl mb-3 shadow-sm"
                  style={{ backgroundColor: isSelected ? "#EEF2FF" : goal.bgColor }}
                >
                  {goal.icon}
                </div>

                <p className="font-bold text-foreground text-sm leading-tight">{goal.name}</p>
                <p
                  className="text-xs font-semibold mt-1"
                  style={{ color: isSelected ? "#4F46E5" : goal.color }}
                >
                  {goal.count}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">{goal.level}</p>
              </button>
            )
          })}
        </div>

        {/* Selected info */}
        {selected && (
          <div
            className="mt-5 p-3.5 rounded-xl flex items-center gap-3 border"
            style={{ backgroundColor: "#EEF2FF", borderColor: "#C7D2FE" }}
          >
            <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />
            <div>
              <p className="text-sm font-semibold text-primary">
                已选择：{goals.find((g) => g.id === selected)?.name}
              </p>
              <p className="text-xs text-primary/70 mt-0.5">
                目标词汇量 {goals.find((g) => g.id === selected)?.count}，接下来将评估你的当前水平
              </p>
            </div>
          </div>
        )}
      </main>

      {/* Bottom action */}
      <div className="px-5 pb-8 pt-3 max-w-lg mx-auto w-full">
        <Button
          onClick={handleNext}
          disabled={!selected || submitting}
          className="w-full h-12 rounded-xl text-sm font-semibold gap-2 disabled:opacity-40 disabled:cursor-not-allowed shadow-md shadow-primary/20"
          style={{ background: selected ? "linear-gradient(135deg, #4F46E5, #6D28D9)" : undefined }}
        >
          {submitting ? "保存中..." : "下一步"}
          <ArrowRight className="w-4 h-4" />
        </Button>
        {error && <p className="text-center text-xs text-red-500 mt-2">{error}</p>}
        <p className="text-center text-xs text-muted-foreground mt-3">
          选好后可随时在设置中更改目标
        </p>
      </div>
    </div>
  )
}
