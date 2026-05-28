import { useTranslation } from "react-i18next"
import { Clock, CheckCircle, Send, Banknote } from "lucide-react"
import type { Payslip } from "@/api/payslip.api"
import { formatDateFR } from "@/lib/date-utils"

interface PayslipTimelineProps {
  payslip: Payslip
}

export function PayslipTimeline({ payslip }: PayslipTimelineProps) {
  const { t } = useTranslation("paie")

  const steps = [
    {
      id: "generated",
      label: t("generer"),
      date: payslip.generatedAt,
      icon: Clock,
      done: true,
    },
    {
      id: "validated",
      label: t("valider"),
      date: payslip.validatedAt,
      icon: CheckCircle,
      done: !!payslip.validatedAt,
    },
    {
      id: "sent",
      label: t("envoyer"),
      date: payslip.sentAt,
      icon: Send,
      done: !!payslip.sentAt,
    },
    {
      id: "paid",
      label: t("payer"),
      date: payslip.paidAt,
      icon: Banknote,
      done: !!payslip.paidAt,
    },
  ]

  return (
    <div className="space-y-3">
      {steps.map((step, idx) => {
        const Icon = step.icon
        return (
          <div key={step.id} className="flex items-start gap-3">
            <div
              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                step.done
                  ? "bg-primary-100 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
            </div>
            <div className="flex-1">
              <p
                className={`text-sm font-medium ${
                  step.done ? "text-foreground" : "text-muted-foreground"
                }`}
              >
                {step.label}
              </p>
              {step.date && (
                <p className="text-xs text-muted-foreground">
                  {formatDateFR(step.date)}
                  {step.id === "validated" && payslip.validatedBy && (
                    <span> par {payslip.validatedBy}</span>
                  )}
                </p>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
