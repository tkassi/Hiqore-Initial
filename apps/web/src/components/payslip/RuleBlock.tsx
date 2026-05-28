import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import type { PayslipRule } from "@/api/payslip.api"
import { useTranslation } from "react-i18next"

interface RuleBlockProps {
  rule: PayslipRule
  onToggle?: (active: boolean) => void
}

export function RuleBlock({ rule, onToggle }: RuleBlockProps) {
  const { t } = useTranslation("paie")

  const typeColor: Record<string, string> = {
    BASE: "bg-muted text-foreground",
    GAIN: "bg-success-100 text-success-700 dark:bg-success-900/30 dark:text-success-400",
    DEDUCTION: "bg-danger-100 text-danger-700 dark:bg-danger-900/30 dark:text-danger-400",
    CONTRIBUTION_SAL: "bg-warning-100 text-warning-700 dark:bg-warning-900/30 dark:text-warning-400",
    CONTRIBUTION_PAT: "bg-accent-100 text-accent-700 dark:bg-accent-900/30 dark:text-accent-400",
    TAX: "bg-danger-100 text-danger-700 dark:bg-danger-900/30 dark:text-danger-400",
    NET: "bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400",
  }

  return (
    <Card className={`transition-opacity ${!rule.active ? "opacity-60" : ""}`}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CardTitle className="text-sm font-semibold">{rule.name}</CardTitle>
            <Badge variant="outline" className={typeColor[rule.type] ?? "bg-muted"}>
              {t(rule.type)}
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">#{rule.priority}</span>
            {onToggle && (
              <Switch checked={rule.active} onCheckedChange={onToggle} />
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        {rule.condition && (
          <div className="rounded bg-muted px-2 py-1 font-mono text-xs">
            IF {rule.condition}
          </div>
        )}
        <div className="rounded bg-muted px-2 py-1 font-mono text-xs">
          {rule.formula}
        </div>
        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
          {rule.baseRef && (
            <span>
              {t("assiette")}: {rule.baseRef}
            </span>
          )}
          {rule.rate && (
            <span>
              {t("taux")}: {(Number(rule.rate) * 100).toFixed(2)}%
            </span>
          )}
          {rule.ceiling && (
            <span>
              {t("plafond")}: {rule.ceiling}
            </span>
          )}
          {rule.isEmployer && (
            <span className="text-accent-600">{t("rule_is_employer")}</span>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
