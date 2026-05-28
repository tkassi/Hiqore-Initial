import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router-dom"
import { LoginSchema } from "@hiqore/shared-types"
import type { z } from "zod"
import { useAuthStore } from "@/stores/auth.store"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, ShieldCheck, ArrowLeft } from "lucide-react"

type LoginFormData = z.infer<typeof LoginSchema>

function getErrorMessage(status: number, t: (key: string) => string): string {
  switch (status) {
    case 401:
      return t("login.errors.401")
    case 403:
      return t("login.errors.403")
    case 429:
      return t("login.errors.429")
    default:
      return t("login.errors.default")
  }
}

export default function LoginPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const {
    login,
    verifyMfa,
    isLoading,
    tempToken,
    loginError,
    mfaError,
    clearErrors,
    isAuthenticated,
    requiresMfa,
  } = useAuthStore()

  const [step, setStep] = useState<"login" | "mfa">("login")
  const [error, setError] = useState<string | null>(null)
  const [mfaCode, setMfaCode] = useState("")

  useEffect(() => {
    if (isAuthenticated) {
      navigate("/dashboard", { replace: true })
    }
  }, [isAuthenticated, navigate])

  // Sync MFA requirement with step change
  useEffect(() => {
    if (requiresMfa && step === "login") {
      setStep("mfa")
    }
  }, [requiresMfa, step])

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(LoginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  })

  const onSubmit = async (data: LoginFormData) => {
    setError(null)
    clearErrors()
    try {
      await login(data.email, data.password, data.tenantId)
    } catch (err) {
      const status = (err as { status?: number })?.status ?? 0
      setError(getErrorMessage(status, t))
    }
  }

  const onMfaSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    clearErrors()
    if (!tempToken || mfaCode.length !== 6) return
    try {
      await verifyMfa(tempToken, mfaCode)
    } catch (err) {
      const status = (err as { status?: number })?.status ?? 0
      setError(getErrorMessage(status, t))
    }
  }

  const displayError = error || loginError || mfaError

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#1B3A6B] to-[#0F2440] px-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white tracking-tight">
            HiQo<span className="text-[#E8B339]">Re</span>
          </h1>
          <p className="text-white/60 mt-2 text-sm">{t("login.subtitle")}</p>
        </div>

        <Card className="bg-white/10 backdrop-blur-md border-white/10 shadow-2xl">
          <CardHeader className="space-y-1">
            <CardTitle className="text-xl text-white">
              {step === "login" ? t("login.title") : t("login.mfaTitle")}
            </CardTitle>
            <CardDescription className="text-white/60">
              {step === "login" ? t("login.subtitle") : t("login.mfaSubtitle")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {displayError && (
              <Alert variant="destructive" className="mb-4 border-danger-500/50 bg-danger-500/10">
                <AlertDescription className="text-danger-200">{displayError}</AlertDescription>
              </Alert>
            )}

            {step === "login" ? (
              <form key="login-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-white/80">
                    {t("login.email")}
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="nom@entreprise.com"
                    className="bg-white/10 border-white/20 text-white placeholder:text-white/40 focus-visible:ring-[#2E86C1]"
                    {...register("email")}
                  />
                  {errors.email && (
                    <p className="text-sm text-danger-300">{errors.email.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password" className="text-white/80">
                    {t("login.password")}
                  </Label>
                  <Input
                    id="password"
                    type="password"
                    className="bg-white/10 border-white/20 text-white placeholder:text-white/40 focus-visible:ring-[#2E86C1]"
                    {...register("password")}
                  />
                  {errors.password && (
                    <p className="text-sm text-danger-300">{errors.password.message}</p>
                  )}
                </div>

                <Button
                  type="submit"
                  className="w-full bg-[#2E86C1] hover:bg-[#2872a5] text-white flex items-center justify-center"
                  disabled={isLoading}
                >
                  <Loader2 className={`mr-2 h-4 w-4 ${isLoading ? "animate-spin" : "hidden"}`} />
                  {t("login.submit")}
                </Button>
              </form>
            ) : (
              <form key="mfa-form" onSubmit={onMfaSubmit} className="space-y-4">
                <div className="flex justify-center mb-4">
                  <div className="h-12 w-12 rounded-full bg-[#2E86C1]/20 flex items-center justify-center">
                    <ShieldCheck className="h-6 w-6 text-[#2E86C1]" />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="mfaCode" className="text-white/80">
                    {t("login.mfaCode")}
                  </Label>
                  <Input
                    id="mfaCode"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="000000"
                    className="bg-white/10 border-white/20 text-white text-center text-2xl tracking-[0.5em] placeholder:text-white/40 focus-visible:ring-[#2E86C1]"
                    value={mfaCode}
                    onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ""))}
                    autoFocus
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full bg-[#2E86C1] hover:bg-[#2872a5] text-white flex items-center justify-center"
                  disabled={isLoading || mfaCode.length !== 6}
                >
                  <Loader2 className={`mr-2 h-4 w-4 ${isLoading ? "animate-spin" : "hidden"}`} />
                  {t("login.mfaSubmit")}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  className="w-full text-white/60 hover:text-white hover:bg-white/10"
                  onClick={() => {
                    setStep("login")
                    setMfaCode("")
                    setError(null)
                    clearErrors()
                  }}
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  {t("login.backToLogin")}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
