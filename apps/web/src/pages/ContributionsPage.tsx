import { useState, useMemo, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { ArrowLeft, Plus, Upload } from "lucide-react"
import { useContributions } from "@/api/payslip.api"
import { useReferenceValues } from "@/api/reference.api"
import { usePermissions } from "@/hooks/usePermissions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { DataTable } from "@/components/common/DataTable"
import { FilterBar } from "@/components/common/FilterBar"
import { SelectField } from "@/components/common/SelectField"
import type { ColumnDef, SortingState, PaginationState } from "@tanstack/react-table"
import type { ContributionRate } from "@/api/payslip.api"
import type { FilterConfig } from "@/components/common/FilterBar"

export default function ContributionsPage() {
  const { t } = useTranslation("paie")
  const navigate = useNavigate()
  const { canViewContributions, canEditRules } = usePermissions()

  const [sorting, setSorting] = useState<SortingState>([])
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })
  const [filters, setFilters] = useState<Record<string, string | string[] | undefined>>({})
  const [showModal, setShowModal] = useState(false)

  const year = new Date().getFullYear()
  const [countryCode, setCountryCode] = useState<string>("FR")

  const { data: contributionsData } = useContributions({
    countryCode: filters.countryCode as string | undefined,
    year: filters.year ? Number(filters.year) : undefined,
  })
  const { data: countries } = useReferenceValues("REF_PAYS")

  const contributions = contributionsData ?? []
  const totalRows = contributions.length
  const pageCount = Math.ceil(totalRows / pagination.pageSize)

  const countryOptions = useMemo(() => {
    return (
      countries?.map((c) => ({
        value: c.refCode,
        label: c.refLabelKey,
      })) ?? [{ value: "FR", label: "France" }]
    )
  }, [countries])

  const filterConfigs: FilterConfig[] = useMemo(
    () => [
      {
        key: "countryCode",
        label: t("country"),
        type: "SELECT",
        options: countryOptions,
      },
      {
        key: "year",
        label: t("annee"),
        type: "SELECT",
        options: [
          { value: String(year), label: String(year) },
          { value: String(year - 1), label: String(year - 1) },
        ],
      },
      {
        key: "type",
        label: t("type"),
        type: "MULTISELECT",
        options: [
          { value: "SALARIAL", label: t("SALARIALE") },
          { value: "PATRONAL", label: t("PATRONALE") },
          { value: "BOTH", label: t("LES_DEUX") },
        ],
      },
    ],
    [countryOptions, year, t]
  )

  const handleFilterChange = useCallback(
    (key: string, value: string | string[] | undefined) => {
      setFilters((prev) => ({ ...prev, [key]: value }))
      setPagination((prev) => ({ ...prev, pageIndex: 0 }))
    },
    []
  )

  const columns = useMemo<ColumnDef<ContributionRate>[]>(
    () => [
      {
        accessorKey: "countryCode",
        header: t("country"),
        size: 100,
      },
      {
        accessorKey: "year",
        header: t("annee"),
        size: 80,
      },
      {
        accessorKey: "label",
        header: t("label"),
      },
      {
        accessorKey: "type",
        header: t("type"),
        size: 120,
        cell: ({ row }) => <span>{t(row.original.type)}</span>,
      },
      {
        accessorKey: "rate",
        header: t("rate_label"),
        size: 100,
        cell: ({ row }) => (
          <span className="tabular-nums">{(Number(row.original.rate) * 100).toFixed(2)}%</span>
        ),
      },
      {
        accessorKey: "ceiling",
        header: t("plafond"),
        size: 120,
        cell: ({ row }) => (
          <span className="tabular-nums">
            {row.original.ceiling
              ? new Intl.NumberFormat("fr-FR", {
                  style: "currency",
                  currency: "EUR",
                }).format(Number(row.original.ceiling))
              : "—"}
          </span>
        ),
      },
      {
        accessorKey: "baseRef",
        header: t("assiette"),
        size: 120,
      },
      {
        accessorKey: "effectiveDate",
        header: t("effective_date"),
        size: 120,
      },
    ],
    [t]
  )

  if (!canViewContributions()) {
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
            <Button variant="ghost" size="sm" onClick={() => navigate("/paie/bullets")}>
              <ArrowLeft className="h-4 w-4 mr-1" />
              {t("bulletins")}
            </Button>
            <span className="text-muted-foreground">|</span>
            <h1 className="text-lg font-bold">{t("contributions_title")}</h1>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-2xl font-bold">{t("contributions_title")}</h2>
          <div className="flex items-center gap-2">
            {canEditRules() && (
              <>
                <Button variant="outline" onClick={() => setShowModal(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  {t("add_rate")}
                </Button>
                <Button variant="outline">
                  <Upload className="mr-2 h-4 w-4" />
                  {t("import_csv")}
                </Button>
              </>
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

        <DataTable
          data={contributions}
          columns={columns}
          pageCount={pageCount}
          pagination={pagination}
          sorting={sorting}
          onPaginationChange={setPagination}
          onSortingChange={setSorting}
          isLoading={false}
          totalRows={totalRows}
        />
      </main>

      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("add_rate")}</DialogTitle>
            <DialogDescription>Ajouter un nouveau taux de cotisation.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>{t("country")}</Label>
              <SelectField
                value={countryCode}
                onChange={setCountryCode}
                options={countryOptions}
              />
            </div>
            <div className="space-y-2">
              <Label>{t("label")}</Label>
              <Input placeholder="URSSAF Maladie..." />
            </div>
            <div className="space-y-2">
              <Label>{t("type")}</Label>
              <SelectField
                value=""
                onChange={() => {}}
                options={[
                  { value: "SALARIAL", label: t("SALARIALE") },
                  { value: "PATRONAL", label: t("PATRONALE") },
                  { value: "BOTH", label: t("LES_DEUX") },
                ]}
              />
            </div>
            <div className="space-y-2">
              <Label>{t("rate_label")}</Label>
              <Input type="number" step="0.01" placeholder="6.5" />
            </div>
            <div className="space-y-2">
              <Label>{t("plafond")}</Label>
              <Input type="number" step="0.01" placeholder="Plafond mensuel" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowModal(false)}>
              {t("cancel")}
            </Button>
            <Button onClick={() => setShowModal(false)}>{t("save_rules")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
