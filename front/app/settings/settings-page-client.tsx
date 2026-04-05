"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  KeyRound,
  LogOut,
  RefreshCw,
  Save,
  Sparkles,
} from "lucide-react"
import { AppBottomNav } from "@/components/layout/app-bottom-nav"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { ApiError, clearAuthToken, getAuthToken } from "@/lib/api/client"
import {
  getLlmSettings,
  getMe,
  listLlmModels,
  updateLlmSettings,
  type Level,
  type UserLlmSettingsResponse,
  type UserMeResponse,
} from "@/lib/api/users"

const CUSTOM_MODEL_VALUE = "__custom__"
const FALLBACK_MODEL_OPTIONS = [
  { value: "gpt-4o", label: "gpt-4o" },
  { value: "gpt-4o-mini", label: "gpt-4o-mini" },
  { value: "gpt-4.1", label: "gpt-4.1" },
  { value: "gpt-4.1-mini", label: "gpt-4.1-mini" },
]

const LEVEL_LABELS: Record<Level, string> = {
  zhongkao: "中考",
  gaokao: "高考",
  cet4: "四级 CET-4",
  cet6: "六级 CET-6",
  kaoyan: "考研",
}

function resolveModelFormState(model: string): { selectedModel: string; customModel: string } {
  const matchedPreset = FALLBACK_MODEL_OPTIONS.some((item) => item.value === model)
  if (matchedPreset) {
    return { selectedModel: model, customModel: "" }
  }
  return { selectedModel: CUSTOM_MODEL_VALUE, customModel: model }
}

function buildModelOptions(models: string[], currentModel: string) {
  const options: Array<{ value: string; label: string }> = []
  const seen = new Set<string>()

  for (const value of [
    ...models,
    currentModel.trim(),
    ...FALLBACK_MODEL_OPTIONS.map((item) => item.value),
  ]) {
    const normalized = value.trim()
    if (!normalized || seen.has(normalized)) {
      continue
    }

    seen.add(normalized)
    options.push({ value: normalized, label: normalized })
  }

  return options
}

export default function SettingsPageClient() {
  const router = useRouter()
  const [refreshKey, setRefreshKey] = useState(0)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null)
  const [me, setMe] = useState<UserMeResponse | null>(null)
  const [llmSettings, setLlmSettings] = useState<UserLlmSettingsResponse | null>(null)
  const [apiBaseUrl, setApiBaseUrl] = useState("")
  const [apiKey, setApiKey] = useState("")
  const [selectedModel, setSelectedModel] = useState(FALLBACK_MODEL_OPTIONS[0].value)
  const [customModel, setCustomModel] = useState("")
  const [availableModels, setAvailableModels] = useState<string[]>([])
  const [modelsLoading, setModelsLoading] = useState(false)
  const [modelsError, setModelsError] = useState<string | null>(null)
  const [modelsBaseUrl, setModelsBaseUrl] = useState<string | null>(null)
  const [modelsRefreshKey, setModelsRefreshKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function loadSettings() {
      setLoading(true)
      setLoadError(null)
      setSaveError(null)
      setSaveSuccess(null)

      const token = getAuthToken()
      if (!token) {
        if (!cancelled) {
          setLoadError("登录状态已失效，请重新登录")
          setLoading(false)
        }
        return
      }

      try {
        const [meResponse, llmResponse] = await Promise.all([getMe(token), getLlmSettings(token)])
        if (cancelled) return

        const nextModelState = resolveModelFormState(llmResponse.model)
        setMe(meResponse)
        setLlmSettings(llmResponse)
        setApiBaseUrl(llmResponse.api_base_url)
        setApiKey("")
        setSelectedModel(nextModelState.selectedModel)
        setCustomModel(nextModelState.customModel)
        setAvailableModels([])
        setModelsError(null)
        setModelsBaseUrl(null)
      } catch (err) {
        if (cancelled) return
        const message = err instanceof ApiError ? err.message : "加载设置失败"
        setLoadError(message)
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadSettings()

    return () => {
      cancelled = true
    }
  }, [refreshKey])

  useEffect(() => {
    if (loading || loadError) {
      return
    }

    const token = getAuthToken()
    const normalizedApiBaseUrl = apiBaseUrl.trim()
    const normalizedApiKey = apiKey.trim()
    const hasSavedApiKey = Boolean(llmSettings?.has_api_key)

    if (!token || !normalizedApiBaseUrl) {
      setAvailableModels([])
      setModelsError(null)
      setModelsBaseUrl(null)
      return
    }

    if (!normalizedApiKey && !hasSavedApiKey) {
      setAvailableModels([])
      setModelsError(null)
      setModelsBaseUrl(null)
      return
    }

    let cancelled = false
    const timer = window.setTimeout(async () => {
      setModelsLoading(true)
      setModelsError(null)

      try {
        const response = await listLlmModels(
          {
            api_base_url: normalizedApiBaseUrl,
            ...(normalizedApiKey ? { api_key: normalizedApiKey } : {}),
          },
          token,
        )

        if (cancelled) {
          return
        }

        setAvailableModels(response.models)
        setModelsBaseUrl(response.api_base_url)
      } catch (err) {
        if (cancelled) {
          return
        }

        const message = err instanceof ApiError ? err.message : "获取模型列表失败"
        setAvailableModels([])
        setModelsBaseUrl(null)
        setModelsError(message)
      } finally {
        if (!cancelled) {
          setModelsLoading(false)
        }
      }
    }, 700)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [apiBaseUrl, apiKey, llmSettings?.has_api_key, loadError, loading, modelsRefreshKey])

  useEffect(() => {
    if (selectedModel !== CUSTOM_MODEL_VALUE) {
      return
    }

    const normalizedCustomModel = customModel.trim()
    if (!normalizedCustomModel) {
      return
    }

    if (availableModels.includes(normalizedCustomModel)) {
      setSelectedModel(normalizedCustomModel)
      setCustomModel("")
    }
  }, [availableModels, customModel, selectedModel])

  const resolvedModel = selectedModel === CUSTOM_MODEL_VALUE ? customModel.trim() : selectedModel
  const hasSavedApiKey = Boolean(llmSettings?.has_api_key)
  const modelOptions = buildModelOptions(availableModels, resolvedModel)
  const modelStatusMessage = !apiBaseUrl.trim()
    ? "填写 API Base URL 后会自动获取模型列表。"
    : !apiKey.trim() && !hasSavedApiKey
      ? "输入 API Key 后会自动获取模型列表；如果之前已经保存过 Key，也会直接使用已保存的 Key。"
      : modelsLoading
        ? "正在自动获取模型列表..."
        : modelsError
          ? modelsError
          : availableModels.length > 0
            ? `已自动获取 ${availableModels.length} 个模型${modelsBaseUrl ? `，来源：${modelsBaseUrl}` : ""}。`
            : "暂未获取到模型列表，你仍然可以手动输入模型名。"
  const initials = me?.nickname?.trim().slice(0, 1) || "你"

  async function handleSave() {
    const token = getAuthToken()
    if (!token) {
      setSaveError("登录状态已失效，请重新登录")
      return
    }

    if (!apiBaseUrl.trim()) {
      setSaveError("请输入 API Base URL")
      return
    }

    if (!resolvedModel) {
      setSaveError("请选择模型或输入自定义模型名")
      return
    }

    setSaving(true)
    setSaveError(null)
    setSaveSuccess(null)

    try {
      const payload: { api_base_url: string; api_key?: string; model: string } = {
        api_base_url: apiBaseUrl.trim(),
        model: resolvedModel,
      }

      if (apiKey.trim()) {
        payload.api_key = apiKey.trim()
      }

      const response = await updateLlmSettings(payload, token)
      const nextModelState = resolveModelFormState(response.model)
      setLlmSettings(response)
      setApiBaseUrl(response.api_base_url)
      setApiKey("")
      setSelectedModel(nextModelState.selectedModel)
      setCustomModel(nextModelState.customModel)
      setSaveSuccess("LLM 设置已保存，后续生成故事会优先使用这组配置。")
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "保存 LLM 设置失败"
      setSaveError(message)
    } finally {
      setSaving(false)
    }
  }

  function handleLogout() {
    clearAuthToken()
    router.replace("/auth/login")
  }

  return (
    <div className="min-h-screen bg-background font-sans">
      <header
        className="sticky top-0 z-40 border-b border-border bg-card/95"
        style={{ backdropFilter: "blur(12px)" }}
      >
        <div className="mx-auto flex h-14 max-w-2xl items-center px-5">
          <h1 className="text-lg font-bold text-foreground">设置</h1>
        </div>
      </header>

      <main className="mx-auto flex max-w-2xl flex-col gap-5 px-5 pt-5 pb-32">
        {loading ? (
          <Card className="rounded-2xl border border-border p-6 shadow-sm">
            <p className="text-sm text-muted-foreground">正在加载设置...</p>
          </Card>
        ) : loadError ? (
          <Alert variant="destructive" className="rounded-2xl border border-destructive/30">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>设置加载失败</AlertTitle>
            <AlertDescription className="space-y-3">
              <p>{loadError}</p>
              <Button
                variant="outline"
                className="h-9 rounded-lg border-destructive/30 text-destructive hover:bg-destructive/5"
                onClick={() => setRefreshKey((value) => value + 1)}
              >
                重新加载
              </Button>
            </AlertDescription>
          </Alert>
        ) : (
          <>
            <section>
              <Card className="overflow-hidden rounded-2xl border border-border shadow-sm">
                <div className="flex items-center gap-4 p-5">
                  <div
                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-lg font-bold text-white shadow-sm"
                    style={{ background: "linear-gradient(135deg, #0F766E, #0EA5E9)" }}
                  >
                    {initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-bold text-foreground">{me?.nickname}</p>
                    <p className="truncate text-sm text-muted-foreground">{me?.email}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Badge
                        className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
                        style={{ backgroundColor: "#ECFEFF", color: "#0F766E" }}
                      >
                        {me ? LEVEL_LABELS[me.current_level] : "未设置等级"}
                      </Badge>
                      <Badge
                        className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
                        style={{ backgroundColor: "#FFF7ED", color: "#C2410C" }}
                      >
                        连续 {me?.streak_days ?? 0} 天
                      </Badge>
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="grid gap-3 p-5 sm:grid-cols-3">
                  <InfoStat label="每日目标" value={`${me?.daily_word_goal ?? 0} 个`} tone="cyan" />
                  <InfoStat label="每篇新词" value={`${me?.words_per_story ?? 0} 个`} tone="amber" />
                  <InfoStat label="默认风格" value={me?.preferred_style ?? "-"} tone="blue" />
                </div>
              </Card>
            </section>

            <section>
              <Card className="rounded-2xl border border-border shadow-sm">
                <div className="flex items-start justify-between gap-4 p-5">
                  <div className="flex items-center gap-2">
                    <div
                      className="flex h-9 w-9 items-center justify-center rounded-xl"
                      style={{ backgroundColor: "#ECFDF5" }}
                    >
                      <Bot className="h-4 w-4" style={{ color: "#047857" }} />
                    </div>
                    <div>
                      <h2 className="text-base font-semibold text-foreground">LLM 设置</h2>
                      <p className="text-sm text-muted-foreground">
                        用户设置优先，未配置时回退到服务端默认值。
                      </p>
                    </div>
                  </div>
                  <Button
                    onClick={handleSave}
                    disabled={saving}
                    className="h-10 rounded-xl px-4 text-sm font-semibold"
                    style={{
                      background: "linear-gradient(135deg, #0F766E, #0EA5E9)",
                      boxShadow: "0 4px 16px rgba(14,165,233,0.18)",
                    }}
                  >
                    <Save className="mr-2 h-4 w-4" />
                    {saving ? "保存中..." : "保存设置"}
                  </Button>
                </div>

                <Separator />

                <div className="space-y-5 p-5">
                  <Alert className="rounded-xl border border-border/70 bg-muted/30">
                    <Sparkles className="h-4 w-4 text-primary" />
                    <AlertTitle>当前生效配置</AlertTitle>
                    <AlertDescription>
                      <p>Base URL：{llmSettings?.api_base_url}</p>
                      <p>模型：{llmSettings?.model}</p>
                      <p>
                        API Key：
                        {llmSettings?.has_api_key
                          ? `已保存 ${llmSettings.api_key_masked ?? ""}`
                          : "未保存用户级 Key，将回退到服务端默认值"}
                      </p>
                    </AlertDescription>
                  </Alert>

                  {saveSuccess ? (
                    <Alert className="rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800">
                      <CheckCircle2 className="h-4 w-4" />
                      <AlertTitle>保存成功</AlertTitle>
                      <AlertDescription>{saveSuccess}</AlertDescription>
                    </Alert>
                  ) : null}

                  {saveError ? (
                    <Alert variant="destructive" className="rounded-xl border border-destructive/30">
                      <AlertCircle className="h-4 w-4" />
                      <AlertTitle>保存失败</AlertTitle>
                      <AlertDescription>{saveError}</AlertDescription>
                    </Alert>
                  ) : null}

                  <div className="space-y-2">
                    <Label htmlFor="api-base-url">API Base URL</Label>
                    <Input
                      id="api-base-url"
                      value={apiBaseUrl}
                      onChange={(event) => setApiBaseUrl(event.target.value)}
                      placeholder="https://api.openai.com/v1"
                      className="h-11 rounded-xl"
                    />
                    <p className="text-xs text-muted-foreground">
                      兼容 OpenAI 协议的服务通常填写到 `/v1` 层级，例如 `https://api.openai.com/v1`。
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="api-key">API Key</Label>
                    <div className="relative">
                      <KeyRound className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="api-key"
                        type="password"
                        value={apiKey}
                        onChange={(event) => setApiKey(event.target.value)}
                        placeholder="留空则保留当前已保存的 API Key"
                        className="h-11 rounded-xl pl-9"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {llmSettings?.has_api_key
                        ? `已保存的 Key：${llmSettings.api_key_masked}`
                        : "当前未保存用户级 API Key。"}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <Label htmlFor="model-select">模型</Label>
                      <Button
                        type="button"
                        variant="outline"
                        className="h-9 rounded-lg"
                        disabled={modelsLoading || !apiBaseUrl.trim() || (!apiKey.trim() && !hasSavedApiKey)}
                        onClick={() => setModelsRefreshKey((value) => value + 1)}
                      >
                        <RefreshCw className={`mr-2 h-4 w-4${modelsLoading ? " animate-spin" : ""}`} />
                        {modelsLoading ? "刷新中..." : "刷新模型"}
                      </Button>
                    </div>
                    <Select value={selectedModel} onValueChange={setSelectedModel}>
                      <SelectTrigger id="model-select" className="h-11 w-full rounded-xl">
                        <SelectValue placeholder="选择模型" />
                      </SelectTrigger>
                      <SelectContent>
                        {modelOptions.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            {item.label}
                          </SelectItem>
                        ))}
                        <SelectItem value={CUSTOM_MODEL_VALUE}>自定义模型名</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className={`text-xs ${modelsError ? "text-destructive" : "text-muted-foreground"}`}>
                      {modelStatusMessage}
                    </p>
                  </div>

                  {selectedModel === CUSTOM_MODEL_VALUE ? (
                    <div className="space-y-2">
                      <Label htmlFor="custom-model">自定义模型名</Label>
                      <Input
                        id="custom-model"
                        value={customModel}
                        onChange={(event) => setCustomModel(event.target.value)}
                        placeholder="例如：gpt-4.1-mini 或 provider-specific-model"
                        className="h-11 rounded-xl"
                      />
                    </div>
                  ) : null}
                </div>
              </Card>
            </section>

            <section>
              <Button
                variant="outline"
                className="h-11 w-full rounded-xl border-destructive/40 font-semibold text-destructive hover:bg-destructive/5"
                onClick={handleLogout}
              >
                <LogOut className="mr-2 h-4 w-4" />
                退出登录
              </Button>
            </section>
          </>
        )}
      </main>

      <AppBottomNav active="settings" />
    </div>
  )
}

function InfoStat({
  label,
  value,
  tone,
}: {
  label: string
  value: string
  tone: "amber" | "blue" | "cyan"
}) {
  const styles = {
    amber: { backgroundColor: "#FFF7ED", color: "#C2410C" },
    blue: { backgroundColor: "#EFF6FF", color: "#1D4ED8" },
    cyan: { backgroundColor: "#ECFEFF", color: "#0F766E" },
  }

  return (
    <div className="rounded-2xl border border-border/60 p-4" style={{ backgroundColor: "#FCFCFD" }}>
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-2 rounded-xl px-3 py-2 text-sm font-semibold" style={styles[tone]}>
        {value}
      </p>
    </div>
  )
}
