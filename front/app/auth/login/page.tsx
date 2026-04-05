"use client"

import { type FormEvent, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Mail, Lock, Eye, EyeOff, MessageCircle, Chrome } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { WordStoryLogo } from "@/components/auth/wordstory-logo"
import { login } from "@/lib/api/auth"
import { ApiError, setAuthToken } from "@/lib/api/client"

export default function LoginPage() {
  const router = useRouter()
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const result = await login({ email, password })
      setAuthToken(result.access_token)
      router.push("/dashboard")
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "登录失败，请稍后重试"
      setError(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 font-sans"
      style={{ background: "linear-gradient(135deg, #4F46E5 0%, #6D28D9 50%, #7C3AED 100%)" }}
    >
      {/* Decorative background blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="absolute -top-32 -left-32 w-96 h-96 rounded-full opacity-20"
          style={{ background: "radial-gradient(circle, #818CF8, transparent 70%)" }}
        />
        <div
          className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full opacity-20"
          style={{ background: "radial-gradient(circle, #F59E0B, transparent 70%)" }}
        />
      </div>

      <div className="relative w-full max-w-sm">
        {/* Logo */}
        <div className="mb-8 flex justify-center">
          <WordStoryLogo size="md" />
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-2xl shadow-black/20 p-7">
          <h2 className="text-xl font-bold text-foreground mb-1">欢迎回来</h2>
          <p className="text-sm text-muted-foreground mb-6">登录你的 WordStory 账号</p>

          <form className="space-y-4" onSubmit={handleSubmit}>
            {/* Email */}
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-sm font-medium text-foreground">
                邮箱 / 手机号
              </Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="输入邮箱或手机号"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 h-11 rounded-xl border-border bg-background text-sm"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-sm font-medium text-foreground">
                  密码
                </Label>
                <Link
                  href="/auth/forgot-password"
                  className="text-xs text-primary hover:text-primary/80 font-medium transition-colors"
                >
                  忘记密码？
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="输入密码"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 pr-10 h-11 rounded-xl border-border bg-background text-sm"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember me */}
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="remember"
                checked={rememberMe}
                onCheckedChange={(v) => setRememberMe(v === true)}
                className="rounded-md data-[state=checked]:bg-primary data-[state=checked]:border-primary"
              />
              <Label htmlFor="remember" className="text-sm text-muted-foreground cursor-pointer">
                记住我
              </Label>
            </div>

            {/* Login button */}
            <Button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-xl text-sm font-semibold shadow-md shadow-primary/30 mt-2"
              style={{ background: "linear-gradient(135deg, #4F46E5, #6D28D9)" }}
            >
              {submitting ? "登录中..." : "登录"}
            </Button>
            {error && <p className="text-sm text-red-500">{error}</p>}
          </form>

          {/* Divider */}
          <div className="flex items-center gap-3 my-5">
            <div className="flex-1 h-px bg-border" />
            <span className="text-xs text-muted-foreground font-medium px-1">或</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          {/* Social login */}
          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="outline"
              className="h-11 rounded-xl border-border text-sm font-medium gap-2 hover:bg-green-50 hover:border-green-300 hover:text-green-700 transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-green-500" />
              微信登录
            </Button>
            <Button
              variant="outline"
              className="h-11 rounded-xl border-border text-sm font-medium gap-2 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 transition-colors"
            >
              <Chrome className="w-4 h-4 text-blue-500" />
              Google
            </Button>
          </div>

          {/* Footer */}
          <p className="text-center text-sm text-muted-foreground mt-6">
            没有账号？{" "}
            <Link href="/auth/register" className="text-primary font-semibold hover:text-primary/80 transition-colors">
              立即注册
            </Link>
          </p>
        </div>

        {/* Bottom hint */}
        <p className="text-center text-xs text-white/50 mt-5">
          登录即表示同意《用户协议》和《隐私政策》
        </p>
      </div>
    </div>
  )
}
