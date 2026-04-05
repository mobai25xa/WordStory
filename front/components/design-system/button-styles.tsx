import { Button } from "@/components/ui/button"
import { Sparkles, BookOpen, ChevronRight, Plus } from "lucide-react"

export function ButtonStyles() {
  return (
    <section>
      <h2 className="text-xl font-semibold text-foreground mb-5">按钮样式 Button Styles</h2>
      <div className="bg-card rounded-xl border border-border shadow-sm p-6 space-y-6">
        {/* Primary */}
        <div className="space-y-3">
          <p className="text-xs font-mono font-medium text-muted-foreground uppercase tracking-wide">Primary</p>
          <div className="flex flex-wrap gap-3 items-center">
            <Button className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl font-medium shadow-sm shadow-primary/20">
              <Sparkles className="w-4 h-4" />
              开始学习
            </Button>
            <Button className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl font-medium shadow-sm shadow-primary/20">
              生成故事
              <ChevronRight className="w-4 h-4" />
            </Button>
            <Button size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg font-medium">
              小号 Small
            </Button>
            <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl font-medium px-8">
              大号 Large
            </Button>
            <Button disabled className="bg-primary text-primary-foreground rounded-xl font-medium opacity-50 cursor-not-allowed">
              禁用 Disabled
            </Button>
          </div>
        </div>

        {/* Secondary */}
        <div className="space-y-3">
          <p className="text-xs font-mono font-medium text-muted-foreground uppercase tracking-wide">Secondary</p>
          <div className="flex flex-wrap gap-3 items-center">
            <Button className="bg-secondary text-secondary-foreground hover:bg-secondary/80 rounded-xl font-medium">
              <BookOpen className="w-4 h-4" />
              我的词汇
            </Button>
            <Button className="bg-secondary text-secondary-foreground hover:bg-secondary/80 rounded-xl font-medium">
              查看全部
            </Button>
          </div>
        </div>

        {/* Accent */}
        <div className="space-y-3">
          <p className="text-xs font-mono font-medium text-muted-foreground uppercase tracking-wide">Accent — Amber</p>
          <div className="flex flex-wrap gap-3 items-center">
            <Button className="bg-accent text-accent-foreground hover:bg-accent/90 rounded-xl font-medium shadow-sm shadow-amber-200">
              <Sparkles className="w-4 h-4" />
              今日挑战
            </Button>
            <Button className="bg-accent text-accent-foreground hover:bg-accent/90 rounded-xl font-medium">
              领取奖励
            </Button>
          </div>
        </div>

        {/* Outline */}
        <div className="space-y-3">
          <p className="text-xs font-mono font-medium text-muted-foreground uppercase tracking-wide">Outline</p>
          <div className="flex flex-wrap gap-3 items-center">
            <Button variant="outline" className="rounded-xl border-primary text-primary hover:bg-primary/5 font-medium">
              <Plus className="w-4 h-4" />
              添加单词
            </Button>
            <Button variant="outline" className="rounded-xl border-border text-foreground hover:bg-muted font-medium">
              取消
            </Button>
            <Button variant="outline" className="rounded-xl border-border text-muted-foreground font-medium" disabled>
              禁用
            </Button>
          </div>
        </div>

        {/* Ghost */}
        <div className="space-y-3">
          <p className="text-xs font-mono font-medium text-muted-foreground uppercase tracking-wide">Ghost</p>
          <div className="flex flex-wrap gap-3 items-center">
            <Button variant="ghost" className="rounded-xl text-primary hover:bg-primary/8 font-medium">
              查看详情
            </Button>
            <Button variant="ghost" className="rounded-xl text-muted-foreground hover:bg-muted font-medium">
              跳过
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}
