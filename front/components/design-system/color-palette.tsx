export function ColorPalette() {
  const colors = [
    {
      label: "Primary — Indigo",
      swatches: [
        { name: "50", hex: "#EEF2FF", cls: "bg-[#EEF2FF]", dark: false },
        { name: "100", hex: "#E0E7FF", cls: "bg-[#E0E7FF]", dark: false },
        { name: "300", hex: "#A5B4FC", cls: "bg-[#A5B4FC]", dark: false },
        { name: "500", hex: "#6366F1", cls: "bg-[#6366F1]", dark: true },
        { name: "600", hex: "#4F46E5", cls: "bg-[#4F46E5]", dark: true },
        { name: "700", hex: "#4338CA", cls: "bg-[#4338CA]", dark: true },
        { name: "900", hex: "#312E81", cls: "bg-[#312E81]", dark: true },
      ],
    },
    {
      label: "Accent — Amber",
      swatches: [
        { name: "50", hex: "#FFFBEB", cls: "bg-[#FFFBEB]", dark: false },
        { name: "100", hex: "#FEF3C7", cls: "bg-[#FEF3C7]", dark: false },
        { name: "300", hex: "#FCD34D", cls: "bg-[#FCD34D]", dark: false },
        { name: "400", hex: "#FBBF24", cls: "bg-[#FBBF24]", dark: false },
        { name: "500", hex: "#F59E0B", cls: "bg-[#F59E0B]", dark: false },
        { name: "600", hex: "#D97706", cls: "bg-[#D97706]", dark: true },
        { name: "700", hex: "#B45309", cls: "bg-[#B45309]", dark: true },
      ],
    },
    {
      label: "Neutral — Gray",
      swatches: [
        { name: "50", hex: "#F9FAFB", cls: "bg-[#F9FAFB]", dark: false },
        { name: "100", hex: "#F3F4F6", cls: "bg-[#F3F4F6]", dark: false },
        { name: "200", hex: "#E5E7EB", cls: "bg-[#E5E7EB]", dark: false },
        { name: "400", hex: "#9CA3AF", cls: "bg-[#9CA3AF]", dark: false },
        { name: "600", hex: "#4B5563", cls: "bg-[#4B5563]", dark: true },
        { name: "800", hex: "#1F2937", cls: "bg-[#1F2937]", dark: true },
        { name: "900", hex: "#111827", cls: "bg-[#111827]", dark: true },
      ],
    },
  ]

  return (
    <section>
      <h2 className="text-xl font-semibold text-foreground mb-5">色彩系统 Color Palette</h2>
      <div className="flex flex-col gap-6">
        {colors.map((group) => (
          <div key={group.label}>
            <p className="text-sm font-medium text-muted-foreground mb-3">{group.label}</p>
            <div className="flex gap-2 flex-wrap">
              {group.swatches.map((s) => (
                <div key={s.name} className="flex flex-col items-center gap-1.5">
                  <div
                    className={`w-14 h-14 rounded-xl border border-border shadow-sm ${s.cls} flex items-end justify-end p-1`}
                  >
                    <span
                      className={`text-[9px] font-semibold leading-none ${s.dark ? "text-white/70" : "text-black/40"}`}
                    >
                      {s.name}
                    </span>
                  </div>
                  <span className="text-[10px] text-muted-foreground font-mono">{s.hex}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
