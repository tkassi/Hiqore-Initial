import { useMemo } from "react"
import { useTranslation } from "react-i18next"
import { PayslipSummaryCard, type SummaryLine } from "./PayslipSummaryCard"
import { PayslipLineTable } from "./PayslipLineTable"
import type { PayslipCalculationResult } from "@/api/payslip.api"

interface SimulationResultPanelProps {
  result: PayslipCalculationResult | null
  isLoading?: boolean
}

export function SimulationResultPanel({ result, isLoading }: SimulationResultPanelProps) {
  const { t } = useTranslation("paie")

  const summaryLines: SummaryLine[] = useMemo(() => {
    if (!result) return []
    return [
      { label: t("salaire_base"), amount: result.baseSalary, type: "gain" },
      { label: t("brut"), amount: result.grossSalary, type: "gain", isSubtotal: true },
      { label: t("cotisations_salariales"), amount: result.totalDeductions, type: "deduction" },
      { label: t("net_imposable"), amount: result.taxableNet, type: "neutral", isSubtotal: true },
      { label: t("IMPOT"), amount: result.taxWithheld, type: "deduction" },
      { label: t("net_a_payer"), amount: result.netPay, type: "neutral", isTotal: true },
    ]
  }, [result, t])

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-32 animate-pulse rounded-md bg-muted" />
        <div className="h-64 animate-pulse rounded-md bg-muted" />
      </div>
    )
  }

  if (!result) {
    return (
      <div className="rounded-md border bg-card p-8 text-center text-muted-foreground">
        {t("resultat_simulation")}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PayslipSummaryCard lines={summaryLines} />
      <PayslipLineTable lines={result.lines} />
    </div>
  )
}
