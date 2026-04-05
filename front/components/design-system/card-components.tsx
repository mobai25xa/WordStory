import { Sparkles, BookOpen, Star, TrendingUp, Clock } from "lucide-react"
import { Button } from "@/components/ui/button"

export function CardComponents() {
  return (
    <section>
      <h2 className="text-xl font-semibold text-foreground mb-5">卡片组件 Card Components</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

        {/* Story Card */}
        <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden group hover:shadow-md transition-shadow">
          <div className="h-36 bg-gradient-to-br from-indigo-500 to-indigo-700 relative p-4 flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <span className="bg-white/20 backdrop-blur text-white text-xs font-semibold px-3 py-1 rounded-full border border-white/30">
                科幻 · Sci-Fi
              </span>
              <span className="bg-white/20 backdrop-blur text-white text-xs font-medium px-2 py-1 rounded-lg border border-white/30 flex items-center gap-1">
                <Clock className="w-3 h-3" /> 5 分钟
              </span>
            </div>
            <div>
              <p className="text-white/60 text-xs font-medium">今日推荐故事</p>
              <h3 className="text-white font-bold text-lg leading-tight mt-0.5">The Last Starship</h3>
            </div>
          </div>
          <div className="p-4">
            <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2">
              In the year 2157, Commander Aria navigated through the <span className="text-primary font-semibold underline decoration-dotted cursor-pointer">nebulous</span> clouds of the Andromeda galaxy...
            </p>
            <div className="flex items-center justify-between mt-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>12 个生词</span>
                </div>
                <div className="flex items-center gap-1 text-xs text-amber-500">
                  <Star className="w-3.5 h-3.5 fill-amber-400" />
                  <span className="font-medium">4.8</span>
                </div>
              </div>
              <Button size="sm" className="bg-primary text-primary-foreground rounded-lg text-xs h-8 px-4 font-medium">
                开始阅读
              </Button>
            </div>
          </div>
        </div>

        {/* Vocab Word Card */}
        <div className="bg-card rounded-xl border border-border shadow-sm p-5 flex flex-col gap-4">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-2xl font-bold text-foreground tracking-tight">serendipity</h3>
              <p className="text-sm text-muted-foreground font-mono mt-0.5">/ˌserənˈdɪpɪti/</p>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              已掌握
            </span>
          </div>
          <div className="bg-muted/50 rounded-lg p-3 border border-border">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">中文释义</p>
            <p className="text-sm text-foreground font-medium">意外的幸运；缘分般的巧合</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">例句</p>
            <p className="text-sm text-foreground leading-relaxed italic">
              &quot;It was pure <strong className="text-primary not-italic">serendipity</strong> that I found my dream job while looking for something else.&quot;
            </p>
          </div>
          <div className="flex gap-2 mt-auto pt-2">
            <Button variant="outline" size="sm" className="flex-1 rounded-lg text-xs border-border">不认识</Button>
            <Button size="sm" className="flex-1 rounded-lg text-xs bg-primary text-primary-foreground">认识了</Button>
          </div>
        </div>

        {/* Daily Progress Card */}
        <div className="bg-card rounded-xl border border-border shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-primary" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">今日学习</p>
                <p className="text-xs text-muted-foreground">2025年4月3日</p>
              </div>
            </div>
            <span className="text-2xl font-bold text-primary">🔥 7</span>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "已学单词", value: "18", unit: "个" },
              { label: "故事完成", value: "2", unit: "篇" },
              { label: "学习时长", value: "24", unit: "分钟" },
            ].map((stat) => (
              <div key={stat.label} className="bg-muted/50 rounded-lg p-3 border border-border text-center">
                <p className="text-xl font-bold text-foreground">{stat.value}<span className="text-xs font-medium text-muted-foreground ml-0.5">{stat.unit}</span></p>
                <p className="text-[10px] text-muted-foreground mt-0.5 leading-tight">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* AI Story Prompt Card */}
        <div className="bg-card rounded-xl border border-border shadow-sm p-5 flex flex-col">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center border border-amber-200">
              <Sparkles className="w-4 h-4 text-amber-600" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">AI 故事生成</p>
              <p className="text-xs text-muted-foreground">选择主题，自动生成含目标词汇的故事</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 mb-4">
            {["🚀 科幻", "🧙 奇幻", "💼 职场", "🌿 自然", "🏙️ 都市"].map((tag) => (
              <button
                key={tag}
                className="text-xs px-3 py-1.5 rounded-full border border-border bg-muted/50 text-foreground font-medium hover:border-primary hover:bg-primary/5 hover:text-primary transition-colors"
              >
                {tag}
              </button>
            ))}
          </div>
          <div className="flex-1 bg-muted/40 rounded-lg p-3 border border-border mb-4">
            <p className="text-xs text-muted-foreground">包含词汇：</p>
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {["nebulous", "ephemeral", "serendipity"].map((w) => (
                <span key={w} className="text-xs px-2 py-0.5 rounded-md bg-primary/10 text-primary font-medium border border-primary/20">{w}</span>
              ))}
            </div>
          </div>
          <Button className="w-full bg-accent text-accent-foreground hover:bg-accent/90 rounded-xl font-semibold">
            <Sparkles className="w-4 h-4 mr-1.5" />
            生成专属故事
          </Button>
        </div>

      </div>
    </section>
  )
}
