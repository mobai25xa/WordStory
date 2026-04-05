import { Progress } from "@/components/ui/progress"

const progressItems = [
  {
    label: "今日词汇目标",
    current: 18,
    total: 20,
    pct: 90,
    color: "bg-primary",
    trackColor: "bg-primary/15",
    valueColor: "text-primary",
    desc: "再学 2 个即完成今日目标！",
  },
  {
    label: "本周故事阅读",
    current: 5,
    total: 7,
    pct: 71,
    color: "bg-emerald-500",
    trackColor: "bg-emerald-100",
    valueColor: "text-emerald-600",
    desc: "本周已读 5 篇，还差 2 篇",
  },
  {
    label: "词汇掌握进度",
    current: 128,
    total: 631,
    pct: 20,
    color: "bg-amber-400",
    trackColor: "bg-amber-100",
    valueColor: "text-amber-600",
    desc: "已掌握 128 / 631 个词汇",
  },
  {
    label: "复习完成度",
    current: 37,
    total: 37,
    pct: 100,
    color: "bg-emerald-500",
    trackColor: "bg-emerald-100",
    valueColor: "text-emerald-600",
    desc: "今日复习全部完成 ✓",
  },
]

export function ProgressBars() {
  return (
    <section>
      <h2 className="text-xl font-semibold text-foreground mb-5">进度条 Progress Bars</h2>
      <div className="bg-card rounded-xl border border-border shadow-sm p-6 space-y-6">
        {progressItems.map((item) => (
          <div key={item.label} className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-foreground">{item.label}</span>
              <div className="flex items-center gap-2">
                <span className={`text-sm font-bold ${item.valueColor}`}>{item.pct}%</span>
                <span className="text-xs text-muted-foreground">
                  {item.current}/{item.total}
                </span>
              </div>
            </div>
            {/* Custom colored progress bar */}
            <div className={`w-full rounded-full h-2.5 ${item.trackColor}`}>
              <div
                className={`h-2.5 rounded-full transition-all duration-700 ${item.color}`}
                style={{ width: `${item.pct}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground">{item.desc}</p>
          </div>
        ))}

        {/* Segmented progress */}
        <div className="space-y-2 pt-2 border-t border-border">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-foreground">词汇状态分布</span>
            <span className="text-xs text-muted-foreground">共 631 词</span>
          </div>
          <div className="flex h-3 w-full rounded-full overflow-hidden gap-0.5">
            <div className="bg-emerald-500 h-full" style={{ width: "20.3%" }} title="已掌握 128" />
            <div className="bg-amber-400 h-full" style={{ width: "8.6%" }} title="学习中 54" />
            <div className="bg-indigo-500 h-full" style={{ width: "5.9%" }} title="待复习 37" />
            <div className="bg-gray-200 h-full flex-1" title="未学 412" />
          </div>
          <div className="flex gap-4 flex-wrap">
            {[
              { color: "bg-emerald-500", label: "已掌握", value: "128" },
              { color: "bg-amber-400", label: "学习中", value: "54" },
              { color: "bg-indigo-500", label: "待复习", value: "37" },
              { color: "bg-gray-300", label: "未学", value: "412" },
            ].map((s) => (
              <div key={s.label} className="flex items-center gap-1.5">
                <span className={`w-2.5 h-2.5 rounded-full ${s.color}`} />
                <span className="text-xs text-muted-foreground">{s.label}</span>
                <span className="text-xs font-semibold text-foreground">{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
