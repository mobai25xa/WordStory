import type { Metadata } from 'next'
import { Analytics } from '@vercel/analytics/next'
import { RouteGuard } from "@/components/layout/route-guard"
import './globals.css'

export const metadata: Metadata = {
  title: 'WordStory',
  description: '通过 AI 故事学习英语词汇',
  generator: 'v0.app',
  icons: {
    icon: '/favicon.svg',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <RouteGuard>{children}</RouteGuard>
        <Analytics />
      </body>
    </html>
  )
}
