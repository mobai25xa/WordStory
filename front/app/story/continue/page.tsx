import { Suspense } from "react"
import ContinuePageClient from "./continue-page-client"

function ContinuePageFallback() {
  return (
    <div className="min-h-screen bg-background font-sans flex items-center justify-center">
      <div className="text-sm text-muted-foreground">正在加载续写页面...</div>
    </div>
  )
}

export default function ContinuePage() {
  return (
    <Suspense fallback={<ContinuePageFallback />}>
      <ContinuePageClient />
    </Suspense>
  )
}
