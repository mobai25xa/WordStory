export function TypographyScale() {
  const scales = [
    { label: "Display", size: "text-5xl", weight: "font-bold", tracking: "tracking-tight", sample: "Learn English Stories", meta: "48px / Bold" },
    { label: "H1", size: "text-4xl", weight: "font-bold", tracking: "tracking-tight", sample: "今日词汇 Today's Words", meta: "36px / Bold" },
    { label: "H2", size: "text-3xl", weight: "font-semibold", tracking: "", sample: "我的学习进度 Progress", meta: "30px / Semibold" },
    { label: "H3", size: "text-2xl", weight: "font-semibold", tracking: "", sample: "词汇卡片 Vocab Card", meta: "24px / Semibold" },
    { label: "H4", size: "text-xl", weight: "font-medium", tracking: "", sample: "故事阅读 Story Reading", meta: "20px / Medium" },
    { label: "Body Large", size: "text-base", weight: "font-normal", tracking: "", sample: "The quick brown fox jumps over the lazy dog. 敏捷的棕色狐狸跳过了懒惰的狗。", meta: "16px / Regular" },
    { label: "Body Small", size: "text-sm", weight: "font-normal", tracking: "", sample: "词汇释义 · Word definition and usage example in context.", meta: "14px / Regular" },
    { label: "Caption", size: "text-xs", weight: "font-medium", tracking: "tracking-wide uppercase", sample: "已学 · MASTERED · 复习提醒", meta: "12px / Medium" },
  ]

  return (
    <section>
      <h2 className="text-xl font-semibold text-foreground mb-5">字体排版 Typography</h2>
      <div className="bg-card rounded-xl border border-border overflow-hidden shadow-sm">
        {scales.map((s, i) => (
          <div
            key={s.label}
            className={`flex items-baseline gap-4 px-6 py-4 ${i !== scales.length - 1 ? "border-b border-border" : ""}`}
          >
            <div className="w-28 shrink-0">
              <span className="text-xs font-mono font-medium text-muted-foreground">{s.label}</span>
              <p className="text-[10px] text-muted-foreground/60 mt-0.5">{s.meta}</p>
            </div>
            <p className={`${s.size} ${s.weight} ${s.tracking} text-foreground leading-snug`}>{s.sample}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
