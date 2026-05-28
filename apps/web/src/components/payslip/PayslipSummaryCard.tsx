import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useTranslation } from "react-i18next"

export interface SummaryLine {
  label: string
  amount: number
  type?: "gain" | "deduction" | "neutral"
  isSubtotal?: boolean
  isTotal?: boolean
}

interface PayslipSummaryCardProps {
  lines: SummaryLine[]
  currency?: string
}

function formatCurrency(amount: number, currency = "EUR") {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency,
  }).format(amount)
}

export function PayslipSummaryCard({ lines, currency = "EUR" }: PayslipSummaryCardProps) {
  const { t } = useTranslation("paie")

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t("resultat_simulation")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {lines.map((line, idx) => (
          <div
            key={idx}
            className={`flex items-center justify-between ${
              line.isTotal ? "border-t pt-2 font-bold" : ""
            } ${line.isSubtotal ? "font-semibold" : ""}`}
          >
            <span
              className={`text-sm ${
                line.type === "gain"
                  ? "text-success-600 dark:text-success-400"
                  : line.type === "deduction"
                  ? "text-danger-600 dark:text-danger-400"
                  : "text-foreground"
              }`}
            >
              {line.label}
            </span>
            <span
              className={`text-sm tabular-nums ${
                line.type === "gain"
                  ? "text-success-600 dark:text-success-400"
                  : line.type === "deduction"
                  ? "text-danger-600 dark:text-danger-400"
                  : "text-foreground"
              }`}
            >
              {formatCurrency(line.amount, currency)}
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
