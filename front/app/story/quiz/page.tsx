import { Suspense } from "react"
import QuizPageClient from "./quiz-page-client"

function QuizPageFallback() {
  return (
    <div className="min-h-screen bg-background font-sans flex items-center justify-center">
      <div className="text-sm text-muted-foreground">正在加载测验...</div>
    </div>
  )
}

export default function QuizPage() {
  return (
    <Suspense fallback={<QuizPageFallback />}>
      <QuizPageClient />
    </Suspense>
  )
}
