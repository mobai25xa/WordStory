import { Badge } from "@/components/ui/badge"
import { CheckCircle2, Clock, RefreshCw, Circle } from "lucide-react"

const statusItems = [
  {
    status: "mastered",
    zh: "已掌握",
    en: "Mastered",
    desc: "已完全掌握，长期记忆",
    count: 128,
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
    dot: "bg-emerald-500",
    icon: CheckCircle2,
    iconColor: "text-emerald-500",
  },
  {
    status: "learning",
    zh: "学习中",
    en: "Learning",
    desc: "正在学习，需要多次复习",
    count: 54,
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
    dot: "bg-amber-400",
    icon: Clock,
    iconColor: "text-amber-500",
  },
  {
    status: "review",
    zh: "待复习",
    en: "Review",
    desc: "已学过，需要及时复习",
    count: 37,
    bg: "bg-indigo-50",
    text: "text-indigo-700",
    border: "border-indigo-200",
    dot: "bg-indigo-500",
    icon: RefreshCw,
    iconColor: "text-indigo-500",
  },
  {
    status: "unknown",
    zh: "未学",
    en: "Unknown",
    desc: "尚未开始学习此词汇",
    count: 412,
    bg: "bg-gray-50",
    text: "text-gray-600",
    border: "border-gray-200",
    dot: "bg-gray-400",
    icon: Circle,
    iconColor: "text-gray-400",
  },
]

export function BadgeStyles() {
  return (
    <section>
      <h2 className="text-xl font-semibold text-foreground mb-5">词汇状态标签 Word Status Badges</h2>
      <div className="space-y-4">
        {/* Inline badge variants */}
        <div className="bg-card rounded-xl border border-border shadow-sm p-6">
          <p className="text-xs font-mono font-medium text-muted-foreground uppercase tracking-wide mb-4">Badge 变体</p>
          <div className="flex flex-wrap gap-3 items-center">
            {statusItems.map((item) => (
              <div key={item.status} className="flex flex-col items-center gap-2">
                {/* Pill badge */}
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${item.bg} ${item.text} ${item.border}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${item.dot}`} />
                  {item.zh} · {item.en}
                </span>
                {/* Compact badge */}
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide border ${item.bg} ${item.text} ${item.border}`}
                >
                  {item.en}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Status cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {statusItems.map((item) => {
            const Icon = item.icon
            return (
              <div
                key={item.status}
                className={`rounded-xl border p-4 ${item.bg} ${item.border}`}
              >
                <div className="flex items-center justify-between mb-3">
                  <Icon className={`w-5 h-5 ${item.iconColor}`} />
                  <span className={`text-2xl font-bold ${item.text}`}>{item.count}</span>
                </div>
                <p className={`text-sm font-semibold ${item.text}`}>{item.zh}</p>
                <p className={`text-xs mt-0.5 ${item.text} opacity-70`}>{item.en}</p>
                <p className={`text-[10px] mt-1.5 ${item.text} opacity-60 leading-relaxed`}>{item.desc}</p>
              </div>
            )
          })}
        </div>

        {/* In-context example */}
        <div className="bg-card rounded-xl border border-border shadow-sm p-6">
          <p className="text-xs font-mono font-medium text-muted-foreground uppercase tracking-wide mb-4">词汇卡片中的标签示例</p>
          <div className="flex flex-wrap gap-3">
            {[
              { word: "serendipity", phonetic: "/ˌserənˈdɪpɪti/", zh: "意外的幸运", status: statusItems[0] },
              { word: "ephemeral", phonetic: "/ɪˈfemərəl/", zh: "短暂的", status: statusItems[1] },
              { word: "benevolent", phonetic: "/bɪˈnevələnt/", zh: "仁慈的", status: statusItems[2] },
              { word: "melancholy", phonetic: "/ˈmelənkɒli/", zh: "忧郁", status: statusItems[3] },
            ].map((item) => (
              <div key={item.word} className="flex items-center gap-3 bg-muted/50 rounded-xl px-4 py-3 border border-border">
                <div>
                  <p className="font-semibold text-foreground">{item.word}</p>
                  <p className="text-xs text-muted-foreground font-mono">{item.phonetic}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{item.zh}</p>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ml-auto ${item.status.bg} ${item.status.text} ${item.status.border}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${item.status.dot}`} />
                  {item.status.zh}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
