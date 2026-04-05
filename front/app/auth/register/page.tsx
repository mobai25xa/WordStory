"use client"

import { type FormEvent, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { User, Mail, Lock, Eye, EyeOff, ShieldCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { WordStoryLogo } from "@/components/auth/wordstory-logo"
import { register } from "@/lib/api/auth"
import { ApiError, setAuthToken } from "@/lib/api/client"

function getStrength(password: string): { score: number; label: string; color: string } {
  if (!password) return { score: 0, label: "", color: "" }
  let score = 0
  if (password.length >= 8) score++
  if (/[A-Z]/.test(password)) score++
  if (/[0-9]/.test(password)) score++
  if (/[^A-Za-z0-9]/.test(password)) score++

  if (score <= 1) return { score, label: "弱", color: "#EF4444" }
  if (score === 2) return { score, label: "一般", color: "#F59E0B" }
  if (score === 3) return { score, label: "较强", color: "#22C55E" }
  return { score, label: "强", color: "#10B981" }
}

export default function RegisterPage() {
  const router = useRouter()
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [nickname, setNickname] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [agreed, setAgreed] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const strength = getStrength(password)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    if (password !== confirmPassword) {
      setError("两次输入的密码不一致")
      return
    }
    setSubmitting(true)
    try {
      const result = await register({ nickname, email, password })
      setAuthToken(result.access_token)
      router.push("/onboarding/step-1")
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "注册失败，请稍后重试"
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
      {/* Decorative blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="absolute -top-24 -right-24 w-80 h-80 rounded-full opacity-20"
          style={{ background: "radial-gradient(circle, #818CF8, transparent 70%)" }}
        />
        <div
          className="absolute bottom-0 -left-24 w-72 h-72 rounded-full opacity-15"
          style={{ background: "radial-gradient(circle, #F59E0B, transparent 70%)" }}
        />
      </div>

      <div className="relative w-full max-w-sm">
        {/* Logo */}
        <div className="mb-7 flex justify-center">
          <WordStoryLogo size="md" />
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-2xl shadow-black/20 p-7">
          <h2 className="text-xl font-bold text-foreground mb-1">创建账号</h2>
          <p className="text-sm text-muted-foreground mb-6">加入 WordStory，开启词汇学习之旅</p>

          <form className="space-y-4" onSubmit={handleSubmit}>
            {/* Nickname */}
            <div className="space-y-1.5">
              <Label htmlFor="nickname" className="text-sm font-medium text-foreground">
                昵称
              </Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="nickname"
                  type="text"
                  placeholder="给自己起个好听的名字"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  className="pl-10 h-11 rounded-xl border-border bg-background text-sm"
                  required
                />
              </div>
            </div>

            {/* Email / Phone */}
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
              <Label htmlFor="password" className="text-sm font-medium text-foreground">
                密码
              </Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="至少8位，建议含大写字母和数字"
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

              {/* Strength indicator */}
              {password && (
                <div className="space-y-1.5 pt-0.5">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className="flex-1 h-1 rounded-full transition-all duration-300"
                        style={{
                          backgroundColor: i <= strength.score ? strength.color : "#E5E7EB",
                        }}
                      />
                    ))}
                  </div>
                  <p className="text-xs font-medium" style={{ color: strength.color }}>
                    密码强度：{strength.label}
                  </p>
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div className="space-y-1.5">
              <Label htmlFor="confirm" className="text-sm font-medium text-foreground">
                确认密码
              </Label>
              <div className="relative">
                <ShieldCheck className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="confirm"
                  type={showConfirm ? "text" : "password"}
                  placeholder="再次输入密码"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="pl-10 pr-10 h-11 rounded-xl border-border bg-background text-sm"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Agreement */}
            <div className="flex items-start gap-2 pt-1">
              <Checkbox
                id="agree"
                checked={agreed}
                onCheckedChange={(v) => setAgreed(v === true)}
                className="mt-0.5 rounded-md data-[state=checked]:bg-primary data-[state=checked]:border-primary"
              />
              <Label htmlFor="agree" className="text-xs text-muted-foreground leading-relaxed cursor-pointer">
                我已阅读并同意{" "}
                <Link href="#" className="text-primary font-semibold hover:underline">
                  《用户协议》
                </Link>
                {" "}和{" "}
                <Link href="#" className="text-primary font-semibold hover:underline">
                  《隐私政策》
                </Link>
              </Label>
            </div>

            {/* Submit */}
            <Button
              type="submit"
              disabled={!agreed || submitting}
              className="w-full h-11 rounded-xl text-sm font-semibold shadow-md shadow-primary/30 mt-1 disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ background: agreed ? "linear-gradient(135deg, #4F46E5, #6D28D9)" : undefined }}
            >
              {submitting ? "创建中..." : "创建账号"}
            </Button>
            {error && <p className="text-sm text-red-500">{error}</p>}
          </form>

          {/* Footer */}
          <p className="text-center text-sm text-muted-foreground mt-6">
            已有账号？{" "}
            <Link href="/auth/login" className="text-primary font-semibold hover:text-primary/80 transition-colors">
              立即登录
            </Link>
          </p>
        </div>

        <p className="text-center text-xs text-white/50 mt-5">
          WordStory · 用故事记住每个单词
        </p>
      </div>
    </div>
  )
}
