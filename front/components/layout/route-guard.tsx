"use client"

import { useEffect, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { getMe } from "@/lib/api/users"
import { ApiError, clearAuthToken, getAuthToken } from "@/lib/api/client"

function isProtectedPath(pathname: string): boolean {
  if (pathname.startsWith("/dashboard")) return true
  if (pathname.startsWith("/story")) return true
  if (pathname.startsWith("/review")) return true
  if (pathname.startsWith("/vocab")) return true
  if (pathname.startsWith("/stats")) return true
  if (pathname.startsWith("/settings")) return true
  return false
}

function isAuthPath(pathname: string): boolean {
  return pathname.startsWith("/auth/login") || pathname.startsWith("/auth/register")
}

function isOnboardingPath(pathname: string): boolean {
  return pathname.startsWith("/onboarding")
}

function needsRouteGuard(pathname: string): boolean {
  return pathname === "/" || isAuthPath(pathname) || isOnboardingPath(pathname) || isProtectedPath(pathname)
}

export function RouteGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    const guarded = needsRouteGuard(pathname)

    async function run() {
      if (!guarded) {
        if (!cancelled) setReady(true)
        return
      }

      if (!cancelled) setReady(false)

      const token = getAuthToken()
      const authPath = isAuthPath(pathname)
      const onboardingPath = isOnboardingPath(pathname)
      const protectedPath = isProtectedPath(pathname)

      if (!token) {
        if (onboardingPath || protectedPath) {
          router.replace("/auth/login")
          return
        }
        if (!cancelled) setReady(true)
        return
      }

      try {
        const me = await getMe(token)
        if (cancelled) return

        if (!me.is_onboarding_complete) {
          if (protectedPath || pathname === "/" || authPath) {
            router.replace("/onboarding/step-1")
            return
          }
          setReady(true)
          return
        }

        if (onboardingPath || pathname === "/" || authPath) {
          router.replace("/dashboard")
          return
        }

        setReady(true)
      } catch (err) {
        if (cancelled) return
        if (err instanceof ApiError && err.status === 401) {
          clearAuthToken()
          if (onboardingPath || protectedPath) {
            router.replace("/auth/login")
            return
          }
        }
        setReady(true)
      }
    }

    void run()
    return () => {
      cancelled = true
    }
  }, [pathname, router])

  if (!ready && needsRouteGuard(pathname)) {
    return (
      <div className="min-h-screen bg-background font-sans flex items-center justify-center">
        <div className="text-sm text-muted-foreground">正在加载...</div>
      </div>
    )
  }

  return <>{children}</>
}

