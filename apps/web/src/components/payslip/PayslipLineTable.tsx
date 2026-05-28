import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { PayslipLine } from "@/api/payslip.api"

interface PayslipLineTableProps {
  lines: PayslipLine[]
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
  }).format(amount)
}

function formatNumber(value?: number) {
  if (value === undefined || value === null) return "-"
  return new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2 }).format(value)
}

export function PayslipLineTable({ lines }: PayslipLineTableProps) {
  const sortedLines = [...lines].sort((a, b) => a.order - b.order)

  const typeColor = (type: string) => {
    switch (type) {
      case "GAIN":
        return "text-success-600 dark:text-success-400"
      case "DEDUCTION":
      case "TAX":
        return "text-danger-600 dark:text-danger-400"
      case "CONTRIBUTION_SAL":
      case "CONTRIBUTION_PAT":
        return "text-warning-600 dark:text-warning-400"
      default:
        return "text-foreground"
    }
  }

  return (
    <div className="rounded-md border overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[100px]">Code</TableHead>
            <TableHead>Libellé</TableHead>
            <TableHead className="text-right">Base</TableHead>
            <TableHead className="text-right">Taux</TableHead>
            <TableHead className="text-right">Montant</TableHead>
            <TableHead>Type</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedLines.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                Aucune ligne de paie.
              </TableCell>
            </TableRow>
          ) : (
            sortedLines.map((line) => (
              <TableRow key={line.id}>
                <TableCell className="font-mono text-xs">{line.code}</TableCell>
                <TableCell className="text-sm">{line.labelKey}</TableCell>
                <TableCell className="text-right text-sm tabular-nums">
                  {formatNumber(line.base)}
                </TableCell>
                <TableCell className="text-right text-sm tabular-nums">
                  {line.rate !== undefined ? `${(line.rate * 100).toFixed(2)}%` : "-"}
                </TableCell>
                <TableCell
                  className={`text-right text-sm tabular-nums font-medium ${typeColor(line.type)}`}
                >
                  {formatCurrency(line.amount)}
                </TableCell>
                <TableCell className="text-xs">
                  <span
                    className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                      line.type === "GAIN"
                        ? "bg-success-100 text-success-700 dark:bg-success-900/30 dark:text-success-400"
                        : line.type === "DEDUCTION" || line.type === "TAX"
                        ? "bg-danger-100 text-danger-700 dark:bg-danger-900/30 dark:text-danger-400"
                        : line.type === "CONTRIBUTION_SAL" || line.type === "CONTRIBUTION_PAT"
                        ? "bg-warning-100 text-warning-700 dark:bg-warning-900/30 dark:text-warning-400"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {line.type}
                  </span>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  )
}
