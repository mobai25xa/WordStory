import { Suspense } from "react"
import ReadPageClient from "./read-page-client"

function ReadPageFallback() {
  return (
    <div className="min-h-screen bg-background font-sans flex items-center justify-center">
      <div className="text-sm text-muted-foreground">正在加载故事...</div>
    </div>
  )
}

export default function ReadPage() {
  return (
    <Suspense fallback={<ReadPageFallback />}>
      <ReadPageClient />
    </Suspense>
  )
}
