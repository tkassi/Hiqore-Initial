import { useState, useMemo } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { ArrowLeft, Play, Save } from "lucide-react"
import { useSimulatePayslip, useGeneratePayslip } from "@/api/payslip.api"
import { useEmployees } from "@/api/employee.api"
import { usePermissions } from "@/hooks/usePermissions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { SelectField } from "@/components/common/SelectField"
import { SimulationResultPanel } from "@/components/payslip/SimulationResultPanel"
import type { PayslipCalculationResult } from "@/api/payslip.api"

export default function PayslipSimulationPage() {
  const { t } = useTranslation("paie")
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { canCreatePayslip } = usePermissions()

  const now = new Date()
  const initialEmployeeId = searchParams.get("employeeId") ?? ""
  const initialPeriod = searchParams.get("period") ?? `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`

  const [employeeId, setEmployeeId] = useState(initialEmployeeId)
  const [period, setPeriod] = useState(initialPeriod)
  const [overrides, setOverrides] = useState({
    baseSalary: "",
    activityRate: "",
    overtimeHours: "",
    primeAmount: "",
    absenceDays: "",
  })
  const [result, setResult] = useState<PayslipCalculationResult | null>(null)

  const simulateMutation = useSimulatePayslip()
  const generateMutation = useGeneratePayslip()

  const { data: employeesData } = useEmployees({ page: 1, pageSize: 100, sort: "firstName:asc" })

  const employeeOptions = useMemo(() => {
    return (
      employeesData?.data.map((e) => ({
        value: e.employeeId,
        label: `${e.firstName} ${e.birthLastName ?? ""}`.trim(),
      })) ?? []
    )
  }, [employeesData])

  const year = Number(period.split("-")[0])
  const month = Number(period.split("-")[1])

  const handleSimulate = () => {
    if (!employeeId) return
    simulateMutation.mutate(
      {
        employeeId,
        month,
        year,
        overrides: {
          baseSalary: overrides.baseSalary ? Number(overrides.baseSalary) : undefined,
          activityRate: overrides.activityRate ? Number(overrides.activityRate) : undefined,
          overtimeHours: overrides.overtimeHours ? Number(overrides.overtimeHours) : undefined,
        },
      },
      {
        onSuccess: (data) => setResult(data),
      }
    )
  }

  const handleSaveDraft = () => {
    if (!employeeId) return
    generateMutation.mutate({ employeeId, month, year })
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => navigate("/paie/bullets")}>
              <ArrowLeft className="h-4 w-4 mr-1" />
              {t("bulletins")}
            </Button>
            <span className="text-muted-foreground">|</span>
            <h1 className="text-lg font-bold">{t("simulation_title")}</h1>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {result && (
          <div className="mb-4 rounded-md bg-yellow-50 p-3 text-sm text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-400">
            {t("simulation_banner")}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Formulaire */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Paramètres</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Salarié</Label>
                  <SelectField
                    value={employeeId}
                    onChange={setEmployeeId}
                    options={employeeOptions}
                    placeholder="Sélectionner un salarié"
                  />
                </div>

                <div className="space-y-2">
                  <Label>{t("period")}</Label>
                  <Input
                    type="month"
                    value={period}
                    onChange={(e) => setPeriod(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label>{t("salaire_base")} (override)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={overrides.baseSalary}
                    onChange={(e) => setOverrides((o) => ({ ...o, baseSalary: e.target.value }))}
                    placeholder="Défaut depuis contrat"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Taux d&apos;activité (override)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={overrides.activityRate}
                    onChange={(e) => setOverrides((o) => ({ ...o, activityRate: e.target.value }))}
                    placeholder="Défaut depuis contrat"
                  />
                </div>

                <div className="space-y-2">
                  <Label>{t("heures_sup")}</Label>
                  <Input
                    type="number"
                    step="0.5"
                    value={overrides.overtimeHours}
                    onChange={(e) => setOverrides((o) => ({ ...o, overtimeHours: e.target.value }))}
                    placeholder="0"
                  />
                </div>

                <div className="space-y-2">
                  <Label>{t("primes")} (montant)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={overrides.primeAmount}
                    onChange={(e) => setOverrides((o) => ({ ...o, primeAmount: e.target.value }))}
                    placeholder="0"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Absences (jours)</Label>
                  <Input
                    type="number"
                    step="0.5"
                    value={overrides.absenceDays}
                    onChange={(e) => setOverrides((o) => ({ ...o, absenceDays: e.target.value }))}
                    placeholder="0"
                  />
                </div>

                <Button
                  className="w-full"
                  onClick={handleSimulate}
                  disabled={!employeeId || simulateMutation.isPending}
                >
                  <Play className="mr-2 h-4 w-4" />
                  {simulateMutation.isPending ? "..." : "Lancer la simulation"}
                </Button>

                {result && canCreatePayslip() && (
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={handleSaveDraft}
                    disabled={generateMutation.isPending}
                  >
                    <Save className="mr-2 h-4 w-4" />
                    {t("save_draft")}
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Résultat */}
          <div className="lg:col-span-2">
            <SimulationResultPanel
              result={result}
              isLoading={simulateMutation.isPending}
            />
          </div>
        </div>
      </main>
    </div>
  )
}
