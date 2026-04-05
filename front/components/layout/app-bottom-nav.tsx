"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Home, BookOpen, Library, BarChart2, Settings } from "lucide-react"
import { cn } from "@/lib/utils"

const tabs = [
  { id: "home",     label: "首页", href: "/dashboard",  icon: Home },
  { id: "read",     label: "阅读", href: "/story/read", icon: BookOpen },
  { id: "vocab",    label: "词汇", href: "/vocab",       icon: Library },
  { id: "stats",    label: "统计", href: "/stats",       icon: BarChart2 },
  { id: "settings", label: "设置", href: "/settings",    icon: Settings },
]

const hrefToId: Record<string, string> = {
  "/dashboard":  "home",
  "/story/read": "read",
  "/story/create": "read",
  "/vocab":      "vocab",
  "/stats":      "stats",
  "/settings":   "settings",
  "/review":     "vocab",
}

interface AppBottomNavProps {
  /** Pass an explicit active id to override pathname detection */
  active?: "home" | "read" | "vocab" | "stats" | "settings"
}

export function AppBottomNav({ active }: AppBottomNavProps) {
  const pathname = usePathname()
  const resolvedActive = active ?? hrefToId[pathname] ?? "home"

  return (
    <>
      <nav
        aria-label="桌面导航"
        className={cn(
          "fixed right-6 top-1/2 z-50 hidden -translate-y-1/2 md:flex",
          "flex-col gap-2 rounded-[28px] border border-border bg-card/90 p-2 shadow-[0_18px_45px_rgba(15,23,42,0.16)]",
        )}
        style={{ backdropFilter: "blur(18px)" }}
      >
        {tabs.map((tab) => {
          const Icon = tab.icon
          const isActive = resolvedActive === tab.id
          return (
            <Link
              key={`${tab.id}-desktop`}
              href={tab.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "group flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-all duration-150",
                isActive
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" strokeWidth={isActive ? 2.4 : 2} />
              <span className="min-w-[3.5rem]">{tab.label}</span>
            </Link>
          )
        })}
      </nav>

      <nav
        aria-label="底部导航"
        className={cn(
          "fixed bottom-0 left-0 right-0 z-50",
          "flex items-stretch h-[60px]",
          "bg-card/95 border-t border-border",
          "pb-[env(safe-area-inset-bottom)]",
          "md:hidden",
        )}
        style={{ backdropFilter: "blur(16px)" }}
      >
        {tabs.map((tab) => {
          const Icon = tab.icon
          const isActive = resolvedActive === tab.id
          return (
            <Link
              key={tab.id}
              href={tab.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "relative flex flex-1 flex-col items-center justify-center gap-[3px] transition-colors duration-150",
                isActive ? "text-primary" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span
                className={cn(
                  "absolute left-1/2 top-0 -translate-x-1/2 rounded-full transition-all duration-200",
                  isActive ? "h-[3px] w-6 bg-primary opacity-100" : "h-[3px] w-0 opacity-0",
                )}
              />

              <Icon
                className={cn(
                  "transition-all duration-200",
                  isActive ? "h-[22px] w-[22px] scale-110" : "h-[20px] w-[20px] scale-100",
                )}
                strokeWidth={isActive ? 2.5 : 1.8}
              />

              <span
                className={cn(
                  "text-[10px] leading-none transition-all duration-150",
                  isActive ? "font-semibold" : "font-medium",
                )}
              >
                {tab.label}
              </span>
            </Link>
          )
        })}
      </nav>
    </>
  )
}
