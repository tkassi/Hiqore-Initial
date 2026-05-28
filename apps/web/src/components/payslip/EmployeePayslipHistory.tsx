import { useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { Eye, Calculator } from "lucide-react"
import { useEmployeePayslipHistory } from "@/api/payslip.api"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { PayslipStatusBadge } from "./PayslipStatusBadge"

interface EmployeePayslipHistoryProps {
  employeeId: string
}

function formatCurrency(amount: string | null | undefined) {
  if (!amount) return "—"
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
  }).format(Number(amount))
}

export function EmployeePayslipHistory({ employeeId }: EmployeePayslipHistoryProps) {
  const { t } = useTranslation("paie")
  const navigate = useNavigate()
  const { data: history, isLoading } = useEmployeePayslipHistory(employeeId)

  if (isLoading) {
    return (
      <div className="flex h-32 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-500 border-t-transparent" />
      </div>
    )
  }

  const bulletins = history ?? []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">{t("last_12_bulletins")}</h3>
        <Button
          variant="outline"
          onClick={() => navigate(`/paie/simulation?employeeId=${employeeId}`)}
        >
          <Calculator className="mr-2 h-4 w-4" />
          {t("simuler_for_employee")}
        </Button>
      </div>

      {bulletins.length === 0 ? (
        <div className="rounded-lg border bg-card p-8 text-center text-muted-foreground">
          {t("no_history")}
        </div>
      ) : (
        <div className="rounded-md border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("period")}</TableHead>
                <TableHead>{t("statut")}</TableHead>
                <TableHead className="text-right">{t("net_a_payer")}</TableHead>
                <TableHead className="text-right">{t("actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bulletins.map((b) => (
                <TableRow key={b.payslipId}>
                  <TableCell className="text-sm font-medium">{b.period}</TableCell>
                  <TableCell>
                    <PayslipStatusBadge status={b.status} />
                  </TableCell>
                  <TableCell className="text-right text-sm tabular-nums">
                    {formatCurrency(b.netPay)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => navigate(`/paie/bullets/${b.payslipId}`)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
