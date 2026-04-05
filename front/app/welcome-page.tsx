import Link from "next/link"
import { ArrowRight, BookOpenText, ChartColumnBig, ClipboardCheck, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"

const highlights = [
  {
    icon: BookOpenText,
    title: "故事里学单词",
    desc: "把目标词放进真实语境，读完就能用起来。",
    color: "#0F766E",
    bg: "#CCFBF1",
  },
  {
    icon: ClipboardCheck,
    title: "阅读后即测验",
    desc: "阅读、作答、反馈一条线完成，不再割裂。",
    color: "#1D4ED8",
    bg: "#DBEAFE",
  },
  {
    icon: ChartColumnBig,
    title: "复习自动推进",
    desc: "按记忆状态安排复习节奏，持续形成闭环。",
    color: "#B45309",
    bg: "#FEF3C7",
  },
]

const flowSteps = [
  "创建故事",
  "阅读并标记词汇",
  "完成小测",
  "进入复习",
]

export default function WelcomePage() {
  return (
    <div className="min-h-screen font-sans relative overflow-hidden bg-slate-50">
      <div className="absolute inset-0 pointer-events-none">
        <div
          className="absolute -top-24 -left-24 w-72 h-72 rounded-full blur-3xl opacity-50"
          style={{ background: "radial-gradient(circle, #99F6E4 0%, transparent 70%)" }}
        />
        <div
          className="absolute top-24 right-0 w-80 h-80 rounded-full blur-3xl opacity-45"
          style={{ background: "radial-gradient(circle, #BFDBFE 0%, transparent 70%)" }}
        />
        <div
          className="absolute -bottom-20 left-1/3 w-80 h-80 rounded-full blur-3xl opacity-35"
          style={{ background: "radial-gradient(circle, #FDE68A 0%, transparent 70%)" }}
        />
      </div>

      <div className="relative max-w-5xl mx-auto px-5 py-7 sm:py-10">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shadow-sm"
              style={{ background: "linear-gradient(135deg, #0F766E, #2563EB)" }}
            >
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-base font-bold text-slate-900 leading-none">WordStory</p>
              <p className="text-xs text-slate-500 mt-1">用故事驱动词汇记忆</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/auth/login">
              <Button variant="outline" className="rounded-xl h-10 px-4">
                登录
              </Button>
            </Link>
            <Link href="/auth/register">
              <Button className="rounded-xl h-10 px-4">注册</Button>
            </Link>
          </div>
        </header>

        <main className="pt-10 sm:pt-14 space-y-8 sm:space-y-10">
          <section className="grid md:grid-cols-2 gap-6 items-center">
            <div>
              <p className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold bg-white border border-slate-200 text-slate-600">
                Learning Flow
              </p>
              <h1 className="mt-4 text-3xl sm:text-4xl font-black tracking-tight text-slate-900 leading-tight">
                把单词放进故事，<br />
                学习路径一次打通
              </h1>
              <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
                从生成故事到阅读评分、测验、复习，WordStory 将每一步自然连接成闭环，减少中断与跳出。
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/auth/register">
                  <Button className="h-11 rounded-xl px-5 text-sm font-semibold gap-2">
                    开始学习
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
                <Link href="/auth/login">
                  <Button variant="outline" className="h-11 rounded-xl px-5 text-sm font-semibold">
                    我有账号
                  </Button>
                </Link>
              </div>
            </div>

            <Card className="rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 bg-white/90">
              <p className="text-sm font-semibold text-slate-900 mb-4">学习流程</p>
              <div className="space-y-3">
                {flowSteps.map((step, index) => (
                  <div key={step} className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                      {index + 1}
                    </div>
                    <p className="text-sm text-slate-700">{step}</p>
                    {index < flowSteps.length - 1 && (
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 ml-auto" />
                    )}
                  </div>
                ))}
              </div>
              <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5">
                <p className="text-xs text-emerald-700 font-medium">
                  登录后会自动根据你的状态进入：`onboarding` 或 `dashboard`
                </p>
              </div>
            </Card>
          </section>

          <section className="grid sm:grid-cols-3 gap-3">
            {highlights.map((item) => {
              const Icon = item.icon
              return (
                <Card key={item.title} className="rounded-2xl border border-slate-200 p-4 bg-white/90 shadow-sm">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center mb-3"
                    style={{ backgroundColor: item.bg }}
                  >
                    <Icon className="w-5 h-5" style={{ color: item.color }} />
                  </div>
                  <p className="text-sm font-bold text-slate-900">{item.title}</p>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{item.desc}</p>
                </Card>
              )
            })}
          </section>
        </main>
      </div>
    </div>
  )
}

