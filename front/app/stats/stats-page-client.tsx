"use client"

import { useEffect, useState } from "react"
import {
  AlertCircle,
  BookMarked,
  BookOpen,
  Brain,
  CalendarDays,
  Flame,
  Loader2,
  TrendingUp,
} from "lucide-react"
import { AppBottomNav } from "@/components/layout/app-bottom-nav"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { ApiError, getAuthToken } from "@/lib/api/client"
import {
  getHeatmap,
  getLevelProgress,
  getMemoryAnalysis,
  getStatisticsOverview,
  getWordGrowth,
  type HeatmapItem,
  type LevelProgressItem,
  type MemoryAnalysisResponse,
  type StatisticsOverviewResponse,
  type WordGrowthItem,
} from "@/lib/api/statistics"
import { cn } from "@/lib/utils"

const HEATMAP_DAYS = 90
const GROWTH_WEEKS = 8
const CHART_H = 120
const CHART_W = 280
const CHART_TOP = 8
const CHART_BOTTOM = 10

const LEVEL_LABELS: Record<string, string> = {
  zhongkao: "中考",
  gaokao: "高考",
  cet4: "四级 CET-4",
  cet6: "六级 CET-6",
  kaoyan: "考研",
}

type HeatmapDay = {
  date: string
  value: number
}

type GrowthPoint = {
  key: string
  label: string
  value: number
}

function formatDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, "0")
  const day = `${date.getDate()}`.padStart(2, "0")
  return `${year}-${month}-${day}`
}

function parseDateOnly(value: string): Date {
  return new Date(`${value}T00:00:00`)
}

function formatShortDate(value: string): string {
  const date = parseDateOnly(value)
  return `${date.getMonth() + 1}/${date.getDate()}`
}

function formatWeekLabel(date: Date): string {
  return `${date.getMonth() + 1}/${date.getDate()}`
}

function buildHeatmapDays(items: HeatmapItem[], totalDays = HEATMAP_DAYS): HeatmapDay[] {
  const valueMap = new Map(items.map((item) => [item.date, item.value]))
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const days: HeatmapDay[] = []
  for (let index = totalDays - 1; index >= 0; index -= 1) {
    const date = new Date(today)
    date.setDate(today.getDate() - index)
    const key = formatDateKey(date)
    days.push({ date: key, value: valueMap.get(key) ?? 0 })
  }

  return days
}

function startOfIsoWeek(input: Date): Date {
  const date = new Date(input)
  date.setHours(0, 0, 0, 0)
  const day = date.getDay()
  const diff = day === 0 ? -6 : 1 - day
  date.setDate(date.getDate() + diff)
  return date
}

function getIsoWeekKey(input: Date): string {
  const start = startOfIsoWeek(input)
  const thursday = new Date(start)
  thursday.setDate(start.getDate() + 3)
  const isoYear = thursday.getFullYear()
  const jan4 = new Date(isoYear, 0, 4)
  const jan4WeekStart = startOfIsoWeek(jan4)
  const diffWeeks = Math.round((start.getTime() - jan4WeekStart.getTime()) / 604800000)
  return `${isoYear}-W${`${diffWeeks + 1}`.padStart(2, "0")}`
}

function buildGrowthSeries(items: WordGrowthItem[], weeks = GROWTH_WEEKS): GrowthPoint[] {
  const valueMap = new Map(items.map((item) => [item.week, item.mastered_delta]))
  const currentWeek = startOfIsoWeek(new Date())
  const series: GrowthPoint[] = []

  for (let index = weeks - 1; index >= 0; index -= 1) {
    const weekStart = new Date(currentWeek)
    weekStart.setDate(currentWeek.getDate() - index * 7)
    const key = getIsoWeekKey(weekStart)
    series.push({
      key,
      label: formatWeekLabel(weekStart),
      value: valueMap.get(key) ?? 0,
    })
  }

  return series
}

function heatmapColor(value: number, maxValue: number): string {
  if (value <= 0 || maxValue <= 0) return "#E5E7EB"

  const ratio = value / maxValue
  if (ratio <= 0.25) return "#C7EFD5"
  if (ratio <= 0.5) return "#77D996"
  if (ratio <= 0.75) return "#22C55E"
  return "#166534"
}

function getChartScaleMax(points: GrowthPoint[]): number {
  const maxValue = Math.max(0, ...points.map((point) => point.value))
  if (maxValue <= 0) {
    return 4
  }
  return Math.max(4, Math.ceil(maxValue / 4) * 4)
}

function toChartY(value: number, scaleMax: number): number {
  const innerHeight = CHART_H - CHART_TOP - CHART_BOTTOM
  return CHART_H - CHART_BOTTOM - (value / scaleMax) * innerHeight
}

function buildChartGeometry(points: GrowthPoint[]) {
  if (points.length === 0) {
    return {
      chartPoints: [] as Array<{ x: number; y: number }>,
      linePath: "",
      areaPath: "",
      scaleMax: 4,
    }
  }

  const scaleMax = getChartScaleMax(points)
  const chartPoints = points.map((point, index) => ({
    x: points.length === 1 ? CHART_W / 2 : (index / (points.length - 1)) * CHART_W,
    y: toChartY(point.value, scaleMax),
  }))

  if (chartPoints.length === 1) {
    return { chartPoints, linePath: `M ${chartPoints[0].x} ${chartPoints[0].y}`, areaPath: "", scaleMax }
  }

  let linePath = `M ${chartPoints[0].x} ${chartPoints[0].y}`
  for (let index = 1; index < chartPoints.length; index += 1) {
    const previous = chartPoints[index - 1]
    const current = chartPoints[index]
    const controlX = (previous.x + current.x) / 2
    linePath += ` C ${controlX} ${previous.y}, ${controlX} ${current.y}, ${current.x} ${current.y}`
  }

  return {
    chartPoints,
    linePath,
    areaPath: `${linePath} L ${CHART_W} ${CHART_H} L 0 ${CHART_H} Z`,
    scaleMax,
  }
}

function buildChartTicks(scaleMax: number): number[] {
  const step = Math.max(1, Math.round(scaleMax / 4))
  return [0, step, step * 2, step * 3, step * 4]
}

function formatMetric(value: number, suffix = ""): string {
  return `${value.toLocaleString()}${suffix}`
}

function formatLevelLabel(level: string): string {
  return LEVEL_LABELS[level] ?? level.toUpperCase()
}

function getLevelVisual(percent: number) {
  if (percent >= 100) {
    return { color: "#16A34A", badgeBg: "#DCFCE7", badgeText: "#166534", badgeLabel: "已完成" }
  }

  if (percent > 0) {
    return { color: "#4F46E5", badgeBg: "#EEF2FF", badgeText: "#4338CA", badgeLabel: "学习中" }
  }

  return { color: "#D1D5DB", badgeBg: "#F3F4F6", badgeText: "#6B7280", badgeLabel: "未开始" }
}

function SummaryCard({
  icon: Icon,
  label,
  value,
  iconColor,
  bg,
}: {
  icon: typeof CalendarDays
  label: string
  value: string
  iconColor: string
  bg: string
}) {
  return (
    <Card className="flex flex-col items-center gap-1.5 rounded-xl border-0 p-3 shadow-sm" style={{ backgroundColor: bg }}>
      <div className="flex h-8 w-8 items-center justify-center rounded-full" style={{ backgroundColor: `${iconColor}22` }}>
        <Icon className="h-4 w-4" style={{ color: iconColor }} strokeWidth={2} />
      </div>
      <p className="text-sm font-extrabold leading-none text-foreground tabular-nums">{value}</p>
      <p className="text-center text-[9px] leading-tight text-muted-foreground">{label}</p>
    </Card>
  )
}

export default function StatsPageClient() {
  const [refreshKey, setRefreshKey] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [overview, setOverview] = useState<StatisticsOverviewResponse | null>(null)
  const [heatmapItems, setHeatmapItems] = useState<HeatmapItem[]>([])
  const [growthItems, setGrowthItems] = useState<WordGrowthItem[]>([])
  const [levelItems, setLevelItems] = useState<LevelProgressItem[]>([])
  const [memory, setMemory] = useState<MemoryAnalysisResponse | null>(null)

  useEffect(() => {
    let cancelled = false

    async function loadStatistics() {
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

      try {
        const [overviewResponse, heatmapResponse, growthResponse, levelResponse, memoryResponse] = await Promise.all([
          getStatisticsOverview(token),
          getHeatmap(token, 3),
          getWordGrowth(token, GROWTH_WEEKS),
          getLevelProgress(token),
          getMemoryAnalysis(token),
        ])

        if (cancelled) {
          return
        }

        setOverview(overviewResponse)
        setHeatmapItems(heatmapResponse.items)
        setGrowthItems(growthResponse.items)
        setLevelItems(levelResponse.items)
        setMemory(memoryResponse)
      } catch (err) {
        if (!cancelled) {
          const message = err instanceof ApiError ? err.message : "加载统计数据失败"
          setError(message)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadStatistics()

    return () => {
      cancelled = true
    }
  }, [refreshKey])

  const overviewData = overview ?? {
    total_words: 0,
    mastered_words: 0,
    reviewing_words: 0,
    learning_words: 0,
    due_today: 0,
    streak_days: 0,
  }
  const memoryData = memory ?? { total_reviewed: 0, average_accuracy: 0, wrong_count: 0 }

  const heatmapDays = buildHeatmapDays(heatmapItems)
  const heatmapMax = Math.max(0, ...heatmapDays.map((day) => day.value))
  const firstHeatmapDate = heatmapDays[0] ? parseDateOnly(heatmapDays[0].date) : new Date()
  const firstDow = (firstHeatmapDate.getDay() + 6) % 7
  const heatmapCells: Array<HeatmapDay | null> = [...Array(firstDow).fill(null), ...heatmapDays]

  const growthSeries = buildGrowthSeries(growthItems)
  const { chartPoints, linePath, areaPath, scaleMax } = buildChartGeometry(growthSeries)
  const chartTicks = buildChartTicks(scaleMax)
  const latestGrowth = growthSeries[growthSeries.length - 1]?.value ?? 0
  const totalGrowth = growthSeries.reduce((sum, item) => sum + item.value, 0)
  const masteryPercent = overviewData.total_words > 0 ? Math.round((overviewData.mastered_words / overviewData.total_words) * 100) : 0
  const accuracyPercent = Math.max(0, Math.min(100, Math.round(memoryData.average_accuracy)))
  const correctReviews = Math.max(0, memoryData.total_reviewed - memoryData.wrong_count)
  const hasHeatmapActivity = heatmapDays.some((day) => day.value > 0)
  const lastActiveHeatmapDay = [...heatmapDays].reverse().find((day) => day.value > 0)
  const hasGrowthData = growthSeries.some((item) => item.value > 0)
  const hasLevelData = levelItems.some((item) => item.total > 0)

  return (
    <div className="min-h-screen bg-background font-sans">
      <header
        className="sticky top-0 z-40 border-b border-border bg-card/95"
        style={{ backdropFilter: "blur(12px)" }}
      >
        <div className="mx-auto flex h-14 max-w-2xl items-center px-5">
          <div>
            <h1 className="text-lg font-bold text-foreground">学习统计</h1>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              学习中 {overviewData.learning_words.toLocaleString()} 个 · 待复习{" "}
              {overviewData.reviewing_words.toLocaleString()} 个
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-5 pt-5 pb-28">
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
        ) : loading ? (
          <Card className="rounded-2xl border border-border p-6 shadow-sm">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              正在同步学习统计...
            </div>
          </Card>
        ) : (
          <>
            <section className="grid grid-cols-4 gap-2.5">
              <SummaryCard
                icon={Flame}
                label="连续打卡"
                value={formatMetric(overviewData.streak_days, "天")}
                iconColor="#EA580C"
                bg="#FFF7ED"
              />
              <SummaryCard
                icon={BookOpen}
                label="累计词汇"
                value={formatMetric(overviewData.total_words)}
                iconColor="#4F46E5"
                bg="#EEF2FF"
              />
              <SummaryCard
                icon={BookMarked}
                label="已掌握"
                value={formatMetric(overviewData.mastered_words)}
                iconColor="#16A34A"
                bg="#F0FDF4"
              />
              <SummaryCard
                icon={CalendarDays}
                label="今日待复习"
                value={formatMetric(overviewData.due_today)}
                iconColor="#0369A1"
                bg="#E0F2FE"
              />
            </section>

            <Card className="rounded-xl border border-border p-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-muted-foreground">当前掌握情况</p>
                  <p className="mt-1 text-sm font-semibold text-foreground">
                    掌握率 {masteryPercent}% · 学习中 {overviewData.learning_words} 个 · 待复习{" "}
                    {overviewData.reviewing_words} 个
                  </p>
                </div>
                <Badge
                  className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
                  style={{ backgroundColor: "#EEF2FF", color: "#4338CA" }}
                >
                  总词量 {overviewData.total_words.toLocaleString()}
                </Badge>
              </div>
              <Progress value={masteryPercent} className="mt-3 h-2" />
            </Card>

            <Card className="rounded-xl border border-border p-4 shadow-sm">
              <div className="mb-3 flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-primary" strokeWidth={2} />
                <h2 className="text-sm font-semibold text-foreground">学习热力图</h2>
                <span className="ml-auto text-[11px] text-muted-foreground">近 90 天</span>
              </div>

              <div className="mb-1 flex gap-[3px] pl-0">
                {["一", "二", "三", "四", "五", "六", "日"].map((label) => (
                  <div key={label} className="w-[13px] text-center text-[8px] text-muted-foreground">
                    {label}
                  </div>
                ))}
              </div>

              <div
                className="grid gap-[3px]"
                style={{ gridTemplateColumns: "repeat(7, 13px)", gridAutoRows: "13px" }}
              >
                {heatmapCells.map((cell, index) =>
                  cell ? (
                    <div
                      key={cell.date}
                      className="rounded-[3px] transition-transform hover:scale-125"
                      style={{ backgroundColor: heatmapColor(cell.value, heatmapMax) }}
                      title={`${cell.date}: ${cell.value > 0 ? `${cell.value} 分钟` : "未学习"}`}
                    />
                  ) : (
                    <div key={`heatmap-empty-${index}`} />
                  ),
                )}
              </div>

              <div className="mt-3 flex items-center gap-1.5">
                <span className="text-[10px] text-muted-foreground">少</span>
                {[0, 1, 2, 3, 4].map((level) => (
                  <div
                    key={level}
                    className="h-[10px] w-[10px] rounded-[2px]"
                    style={{
                      backgroundColor:
                        level === 0
                          ? "#E5E7EB"
                          : heatmapColor((heatmapMax / 4) * level, heatmapMax || 4),
                    }}
                  />
                ))}
                <span className="text-[10px] text-muted-foreground">多</span>
                <span className="ml-auto text-[10px] text-muted-foreground">
                  {hasHeatmapActivity
                    ? `最近记录 ${formatShortDate(lastActiveHeatmapDay?.date ?? formatDateKey(new Date()))}`
                    : "近 90 天暂无学习日志"}
                </span>
              </div>
            </Card>

            <Card className="rounded-xl border border-border p-4 shadow-sm">
              <div className="mb-4 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" strokeWidth={2} />
                <h2 className="text-sm font-semibold text-foreground">近 8 周新增词汇</h2>
                <span className="ml-auto text-[11px] font-bold text-primary tabular-nums">
                  共 +{totalGrowth.toLocaleString()} 词
                </span>
              </div>

              <div className="w-full overflow-x-auto">
                <svg
                  viewBox={`0 0 ${CHART_W} ${CHART_H + 28}`}
                  className="w-full"
                  style={{ minWidth: 240 }}
                  aria-label="近 8 周新增词汇折线图"
                >
                  {chartTicks.map((tick) => (
                    <g key={tick}>
                      <line
                        x1={0}
                        y1={toChartY(tick, scaleMax)}
                        x2={CHART_W}
                        y2={toChartY(tick, scaleMax)}
                        stroke="#E5E7EB"
                        strokeWidth={0.8}
                        strokeDasharray="4 4"
                      />
                      <text x={0} y={toChartY(tick, scaleMax) - 2} fontSize={8} fill="#9CA3AF">
                        {tick}
                      </text>
                    </g>
                  ))}

                  <defs>
                    <linearGradient id="statsAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#4F46E5" stopOpacity="0.18" />
                      <stop offset="100%" stopColor="#4F46E5" stopOpacity="0" />
                    </linearGradient>
                  </defs>

                  {areaPath ? <path d={areaPath} fill="url(#statsAreaGrad)" /> : null}
                  {linePath ? (
                    <path
                      d={linePath}
                      fill="none"
                      stroke="#4F46E5"
                      strokeWidth={2.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ) : null}

                  {chartPoints.map((point, index) => (
                    <circle
                      key={growthSeries[index]?.key ?? index}
                      cx={point.x}
                      cy={point.y}
                      r={index === chartPoints.length - 1 ? 5 : 3}
                      fill={index === chartPoints.length - 1 ? "#4F46E5" : "#fff"}
                      stroke="#4F46E5"
                      strokeWidth={index === chartPoints.length - 1 ? 0 : 2}
                    />
                  ))}

                  {chartPoints.length > 0 ? (
                    <>
                      <rect
                        x={chartPoints[chartPoints.length - 1].x - 20}
                        y={chartPoints[chartPoints.length - 1].y - 20}
                        width={40}
                        height={14}
                        rx={4}
                        fill="#4F46E5"
                      />
                      <text
                        x={chartPoints[chartPoints.length - 1].x}
                        y={chartPoints[chartPoints.length - 1].y - 10}
                        textAnchor="middle"
                        fontSize={8}
                        fill="#fff"
                        fontWeight="700"
                      >
                        {latestGrowth}词
                      </text>
                    </>
                  ) : null}

                  {chartPoints.map((point, index) => (
                    <text
                      key={`${growthSeries[index]?.key ?? index}-label`}
                      x={point.x}
                      y={CHART_H + 18}
                      textAnchor="middle"
                      fontSize={9}
                      fill="#9CA3AF"
                    >
                      {growthSeries[index]?.label}
                    </text>
                  ))}
                </svg>
              </div>

              {!hasGrowthData ? (
                <p className="mt-2 text-xs text-muted-foreground">近 8 周还没有新增词汇记录。</p>
              ) : null}
            </Card>

            <Card className="rounded-xl border border-border p-4 shadow-sm">
              <div className="mb-4 flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-primary" strokeWidth={2} />
                <h2 className="text-sm font-semibold text-foreground">各等级进度</h2>
              </div>

              {hasLevelData ? (
                <div className="space-y-3.5">
                  {levelItems.map((level) => {
                    const percent = level.total > 0 ? Math.round((level.mastered / level.total) * 100) : 0
                    const visual = getLevelVisual(percent)

                    return (
                      <div key={level.level}>
                        <div className="mb-1.5 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span
                              className={cn(
                                "text-sm font-semibold",
                                percent === 0 ? "text-muted-foreground" : "text-foreground",
                              )}
                            >
                              {formatLevelLabel(level.level)}
                            </span>
                            <Badge
                              className="rounded-full px-1.5 py-0 text-[9px] font-bold"
                              style={{ backgroundColor: visual.badgeBg, color: visual.badgeText }}
                            >
                              {visual.badgeLabel}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] text-muted-foreground">
                              {level.mastered.toLocaleString()} / {level.total.toLocaleString()} 词
                            </span>
                            <span className="text-xs font-bold tabular-nums" style={{ color: visual.color }}>
                              {percent}%
                            </span>
                          </div>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{ width: `${percent}%`, backgroundColor: visual.color }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">当前还没有可展示的等级进度。</p>
              )}
            </Card>

            <Card className="rounded-xl border border-border p-4 shadow-sm">
              <div className="mb-4 flex items-center gap-2">
                <Brain className="h-4 w-4 text-primary" strokeWidth={2} />
                <h2 className="text-sm font-semibold text-foreground">记忆分析</h2>
              </div>

              <div className="flex items-start gap-4">
                <div className="relative h-20 w-20 shrink-0">
                  <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90">
                    <circle cx="40" cy="40" r="32" fill="none" stroke="#E5E7EB" strokeWidth="7" />
                    <circle
                      cx="40"
                      cy="40"
                      r="32"
                      fill="none"
                      stroke="#4F46E5"
                      strokeWidth="7"
                      strokeDasharray={`${2 * Math.PI * 32}`}
                      strokeDashoffset={`${2 * Math.PI * 32 * (1 - accuracyPercent / 100)}`}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-base font-extrabold leading-none text-foreground tabular-nums">
                      {accuracyPercent}%
                    </span>
                    <span className="mt-0.5 text-[9px] text-muted-foreground">准确率</span>
                  </div>
                </div>

                <div className="flex-1 space-y-3">
                  <div>
                    <p className="mb-1.5 text-xs text-muted-foreground">历史复习准确率</p>
                    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${accuracyPercent}%`, backgroundColor: "#4F46E5" }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { label: "总复习次数", value: memoryData.total_reviewed, bg: "#F8FAFC", color: "#334155" },
                      { label: "答对次数", value: correctReviews, bg: "#F0FDF4", color: "#166534" },
                      { label: "答错次数", value: memoryData.wrong_count, bg: "#FEF2F2", color: "#B91C1C" },
                    ].map((item) => (
                      <div key={item.label} className="rounded-xl px-3 py-2" style={{ backgroundColor: item.bg }}>
                        <p className="text-[10px] text-muted-foreground">{item.label}</p>
                        <p className="mt-1 text-sm font-bold tabular-nums" style={{ color: item.color }}>
                          {item.value.toLocaleString()}
                        </p>
                      </div>
                    ))}
                  </div>

                  <p className="text-xs text-muted-foreground">
                    {memoryData.total_reviewed > 0
                      ? `累计完成 ${memoryData.total_reviewed.toLocaleString()} 次词汇复习，当前平均准确率 ${accuracyPercent}%。`
                      : "还没有复习记录，完成阅读测验或复习后，这里会开始显示你的记忆表现。"}
                  </p>
                </div>
              </div>
            </Card>
          </>
        )}
      </main>

      <AppBottomNav active="stats" />
    </div>
  )
}
