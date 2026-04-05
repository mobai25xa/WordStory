import { BookOpen, Sparkles } from "lucide-react"

interface WordStoryLogoProps {
  size?: "sm" | "md" | "lg"
}

export function WordStoryLogo({ size = "md" }: WordStoryLogoProps) {
  const iconSize = size === "sm" ? "w-8 h-8" : size === "lg" ? "w-14 h-14" : "w-11 h-11"
  const bookSize = size === "sm" ? "w-4 h-4" : size === "lg" ? "w-7 h-7" : "w-5 h-5"
  const sparkSize = size === "sm" ? "w-2.5 h-2.5 -top-0.5 -right-0.5" : size === "lg" ? "w-4 h-4 -top-1 -right-1" : "w-3 h-3 -top-0.5 -right-0.5"
  const titleSize = size === "sm" ? "text-xl" : size === "lg" ? "text-3xl" : "text-2xl"
  const taglineSize = size === "sm" ? "text-xs" : size === "lg" ? "text-sm" : "text-xs"

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative">
        <div
          className={`${iconSize} rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/30`}
          style={{ background: "linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)" }}
        >
          <BookOpen className={`${bookSize} text-white`} strokeWidth={2.5} />
        </div>
        <div
          className={`absolute ${sparkSize} rounded-full flex items-center justify-center`}
          style={{ background: "linear-gradient(135deg, #F59E0B, #EF4444)" }}
        >
          <Sparkles className="w-full h-full p-0.5 text-white" />
        </div>
      </div>
      <div className="text-center">
        <h1 className={`${titleSize} font-bold text-white leading-none tracking-tight`}>WordStory</h1>
        <p className={`${taglineSize} text-white/70 mt-1.5 font-medium tracking-wide`}>用故事记住每个单词</p>
      </div>
    </div>
  )
}
