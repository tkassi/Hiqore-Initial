import { useState, useMemo, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import {
  type ColumnDef,
  type SortingState,
  type PaginationState,
} from "@tanstack/react-table"
import {
  Eye,
  Pencil,
  Trash2,
  Plus,
  Download,
  Calculator,
  CheckCircle,
  Send,
  Banknote,
  FileDown,
} from "lucide-react"
import {
  usePayslips,
  useGeneratePayslip,
  useValidatePayslip,
  useSendPayslip,
  usePayPayslip,
  useDeletePayslip,
} from "@/api/payslip.api"
import { useEmployees } from "@/api/employee.api"
import { usePermissions } from "@/hooks/usePermissions"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { PayslipStatusBadge } from "@/components/payslip/PayslipStatusBadge"
import { FilterBar } from "@/components/common/FilterBar"
import { DataTable } from "@/components/common/DataTable"
import { SelectField } from "@/components/common/SelectField"
import type { Payslip } from "@/api/payslip.api"
import type { FilterConfig } from "@/components/common/FilterBar"

function formatCurrency(amount: string | null | undefined) {
  if (!amount) return "—"
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
  }).format(Number(amount))
}

export default function PayslipListPage() {
  const { t } = useTranslation("paie")
  const navigate = useNavigate()
  const { canCreatePayslip, canValidatePayslip, canAccessPayslip, isPayslipReadOnly, role } = usePermissions()

  const now = new Date()
  const [period, setPeriod] = useState(now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0"))
  const [sorting, setSorting] = useState<SortingState>([])
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })
  const [filters, setFilters] = useState<Record<string, string | string[] | undefined>>({})
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [showGenerateModal, setShowGenerateModal] = useState(false)
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>("")

  const generateMutation = useGeneratePayslip()
  const validateMutation = useValidatePayslip()
  const sendMutation = useSendPayslip()
  const payMutation = usePayPayslip()
  const deleteMutation = useDeletePayslip()

  const year = Number(period.split("-")[0])
  const month = Number(period.split("-")[1])

  const query = useMemo(
    () => ({
      page: pagination.pageIndex + 1,
      pageSize: pagination.pageSize,
      sort: sorting.length > 0 ? `${sorting[0].id}:${sorting[0].desc ? "desc" : "asc"}` : "period:desc",
      month,
      year,
      employeeId: filters.employeeId as string | undefined,
      status: filters.status as "DRAFT" | "VALIDATED" | "SENT" | "PAID" | undefined,
    }),
    [pagination, sorting, month, year, filters]
  )

  const { data, isLoading } = usePayslips(query)
  const { data: employeesData } = useEmployees({ page: 1, pageSize: 100, sort: "firstName:asc" })

  const payslips = data?.data ?? []
  const totalRows = data?.meta?.total ?? 0
  const pageCount = Math.ceil(totalRows / pagination.pageSize)

  const employeeOptions = useMemo(() => {
    return (
      employeesData?.data.map((e) => ({
        value: e.employeeId,
        label: `${e.firstName} ${e.birthLastName ?? ""}`.trim(),
      })) ?? []
    )
  }, [employeesData])

  const filterConfigs: FilterConfig[] = useMemo(
    () => [
      {
        key: "status",
        label: t("statut"),
        type: "MULTISELECT",
        options: [
          { value: "DRAFT", label: t("DRAFT") },
          { value: "VALIDATED", label: t("VALIDATED") },
          { value: "SENT", label: t("SENT") },
          { value: "PAID", label: t("PAID") },
        ],
      },
    ],
    [t]
  )

  const handleFilterChange = useCallback(
    (key: string, value: string | string[] | undefined) => {
      setFilters((prev) => ({ ...prev, [key]: value }))
      setPagination((prev) => ({ ...prev, pageIndex: 0 }))
    },
    []
  )

  const handleGenerate = useCallback(() => {
    if (!selectedEmployeeId) return
    generateMutation.mutate(
      { employeeId: selectedEmployeeId, month, year },
      {
        onSuccess: () => {
          setShowGenerateModal(false)
          setSelectedEmployeeId("")
        },
      }
    )
  }, [selectedEmployeeId, month, year, generateMutation])

  const handleGenerateAll = useCallback(() => {
    // Batch generation would need a dedicated endpoint; for now we iterate
    const activeEmployees = employeesData?.data.filter((e) => e.status === "ACTIVE") ?? []
    activeEmployees.forEach((emp) => {
      generateMutation.mutate({ employeeId: emp.employeeId, month, year })
    })
  }, [employeesData, month, year, generateMutation])

  const handleDelete = useCallback(() => {
    if (!deleteId) return
    deleteMutation.mutate(deleteId, {
      onSuccess: () => setDeleteId(null),
    })
  }, [deleteId, deleteMutation])

  const columns = useMemo<ColumnDef<Payslip>[]>(
    () => [
      {
        accessorKey: "employee.employeeNumber",
        header: t("matricule"),
        size: 120,
        cell: ({ row }) => (
          <span className="font-mono text-xs">{row.original.employee?.employeeNumber ?? "—"}</span>
        ),
      },
      {
        id: "fullName",
        header: t("nom_complet"),
        accessorFn: (row) =>
          `${row.employee?.firstName ?? ""} ${row.employee?.birthLastName ?? ""}`.trim(),
        cell: ({ row }) => (
          <span className="font-medium">
            {row.original.employee?.firstName} {row.original.employee?.birthLastName}
          </span>
        ),
      },
      {
        accessorKey: "period",
        header: t("period"),
        size: 100,
        cell: ({ row }) => (
          <span className="text-sm">{row.original.period}</span>
        ),
      },
      {
        accessorKey: "status",
        header: t("statut"),
        size: 120,
        cell: ({ row }) => <PayslipStatusBadge status={row.original.status} />,
      },
      {
        accessorKey: "grossSalary",
        header: t("brut"),
        size: 120,
        cell: ({ row }) => (
          <span className="text-sm tabular-nums">
            {role === "RH_GESTIONNAIRE" ? "---" : formatCurrency(row.original.grossSalary)}
          </span>
        ),
      },
      {
        accessorKey: "taxableNet",
        header: t("net_imposable"),
        size: 120,
        cell: ({ row }) => (
          <span className="text-sm tabular-nums">
            {role === "RH_GESTIONNAIRE" ? "---" : formatCurrency(row.original.taxableNet)}
          </span>
        ),
      },
      {
        accessorKey: "netPay",
        header: t("net_a_payer"),
        size: 120,
        cell: ({ row }) => (
          <span className="text-sm tabular-nums font-medium">
            {role === "RH_GESTIONNAIRE" ? "---" : formatCurrency(row.original.netPay)}
          </span>
        ),
      },
      {
        id: "actions",
        header: "",
        size: 180,
        cell: ({ row }) => {
          const p = row.original
          const readOnly = isPayslipReadOnly(p.status)
          return (
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => navigate(`/paie/bullets/${p.payslipId}`)}
              >
                <Eye className="h-4 w-4" />
              </Button>
              {!readOnly && canCreatePayslip() && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => navigate(`/paie/bullets/${p.payslipId}?mode=edit`)}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
              )}
              {p.status === "DRAFT" && canValidatePayslip() && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-primary-600"
                  onClick={() => validateMutation.mutate(p.payslipId)}
                  disabled={validateMutation.isPending}
                >
                  <CheckCircle className="h-4 w-4" />
                </Button>
              )}
              {p.status === "VALIDATED" && canValidatePayslip() && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-warning-600"
                  onClick={() => sendMutation.mutate(p.payslipId)}
                  disabled={sendMutation.isPending}
                >
                  <Send className="h-4 w-4" />
                </Button>
              )}
              {p.status === "SENT" && canValidatePayslip() && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-success-600"
                  onClick={() => payMutation.mutate(p.payslipId)}
                  disabled={payMutation.isPending}
                >
                  <Banknote className="h-4 w-4" />
                </Button>
              )}
              {p.status === "DRAFT" && canCreatePayslip() && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-danger-500 hover:text-danger-600"
                  onClick={() => setDeleteId(p.payslipId)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          )
        },
      },
    ],
    [t, role, isPayslipReadOnly, canCreatePayslip, canValidatePayslip, navigate, validateMutation, sendMutation, payMutation]
  )

  if (!canAccessPayslip()) {
    return (
      <div className="flex h-[60vh] items-center justify-center text-muted-foreground">
        Accès interdit
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-primary-500">
              HiQo<span className="text-accent-500">Re</span>
            </h1>
            <span className="text-muted-foreground">|</span>
            <span className="text-sm text-muted-foreground">{t("list_title")}</span>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <h2 className="text-2xl font-bold">{t("list_title")}</h2>
            <input
              type="month"
              value={period}
              onChange={(e) => {
                setPeriod(e.target.value)
                setPagination((prev) => ({ ...prev, pageIndex: 0 }))
              }}
              className="rounded-md border bg-background px-3 py-1.5 text-sm"
            />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {canCreatePayslip() && (
              <Button variant="outline" onClick={handleGenerateAll}>
                <FileDown className="mr-2 h-4 w-4" />
                {t("generate_all")}
              </Button>
            )}
            <Button variant="outline" onClick={() => navigate("/paie/simulation")}>
              <Calculator className="mr-2 h-4 w-4" />
              {t("quick_simulation")}
            </Button>
            <Button variant="outline">
              <Download className="mr-2 h-4 w-4" />
              {t("export_pdf")}
            </Button>
            {canCreatePayslip() && (
              <Button onClick={() => setShowGenerateModal(true)}>
                <Plus className="mr-2 h-4 w-4" />
                {t("new_bulletin")}
              </Button>
            )}
          </div>
        </div>

        <div className="mb-4">
          <FilterBar
            filters={filterConfigs}
            values={filters}
            onChange={handleFilterChange}
          />
        </div>

        <div className="mb-4">
          <SelectField
            value={filters.employeeId as string | undefined}
            onChange={(v) => handleFilterChange("employeeId", v)}
            options={employeeOptions}
            placeholder={t("nom_complet")}
          />
        </div>

        <DataTable
          data={payslips}
          columns={columns}
          pageCount={pageCount}
          pagination={pagination}
          sorting={sorting}
          onPaginationChange={setPagination}
          onSortingChange={setSorting}
          isLoading={isLoading}
          totalRows={totalRows}
          onRowDoubleClick={(row) => navigate(`/paie/bullets/${row.payslipId}`)}
        />

        {payslips.length === 0 && !isLoading && (
          <div className="mt-8 text-center text-muted-foreground">
            {t("empty_state")}
          </div>
        )}
      </main>

      <Dialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("confirm_delete")}</DialogTitle>
            <DialogDescription>{t("delete_desc")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>
              {t("cancel")}
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleteMutation.isPending}>
              {deleteMutation.isPending ? "..." : t("delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showGenerateModal} onOpenChange={setShowGenerateModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("new_bulletin")}</DialogTitle>
            <DialogDescription>
              {t("period")}: {period}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <SelectField
              value={selectedEmployeeId}
              onChange={setSelectedEmployeeId}
              options={employeeOptions}
              placeholder={t("nom_complet")}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowGenerateModal(false)}>
              {t("cancel")}
            </Button>
            <Button onClick={handleGenerate} disabled={!selectedEmployeeId || generateMutation.isPending}>
              {generateMutation.isPending ? "..." : t("generer")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
