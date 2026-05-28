import { useState, useMemo, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import {
  type ColumnDef,
  type SortingState,
  type PaginationState,
} from "@tanstack/react-table"
import { Eye, Pencil, Trash2, Plus, Download } from "lucide-react"
import { useEmployees, useDeleteEmployee } from "@/api/employee.api"
import { useReferenceValues } from "@/api/reference.api"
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
import { BadgeField } from "@/components/common/BadgeField"
import { FilterBar } from "@/components/common/FilterBar"
import { DataTable } from "@/components/common/DataTable"
import { formatDateFR } from "@/lib/date-utils"
import type { Employee } from "@/api/employee.api"
import type { FilterConfig } from "@/components/common/FilterBar"

export default function EmployeeListPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { canDelete } = usePermissions()
  const deleteMutation = useDeleteEmployee()

  const [sorting, setSorting] = useState<SortingState>([])
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })
  const [search, setSearch] = useState("")
  const [filters, setFilters] = useState<Record<string, string | string[] | undefined>>({})
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const sortParam = useMemo(() => {
    if (sorting.length === 0) return "createdAt:desc"
    const [{ id, desc }] = sorting
    const fieldMap: Record<string, string> = {
      fullName: "firstName",
      employeeNumber: "employeeNumber",
      status: "status",
    }
    const field = fieldMap[id] ?? id
    return `${field}:${desc ? "desc" : "asc"}`
  }, [sorting])

  const query = useMemo(
    () => ({
      page: pagination.pageIndex + 1,
      pageSize: pagination.pageSize,
      sort: sortParam,
      search: search || undefined,
      status: filters.status as "ACTIVE" | "SUSPENDED" | "LEFT" | undefined,
      departmentId: filters.departmentId as string | undefined,
      ctrTypeId: Array.isArray(filters.ctrTypeId)
        ? (filters.ctrTypeId[0] as "CDI" | "CDD" | "ALTERNANCE" | "STAGE")
        : (filters.ctrTypeId as "CDI" | "CDD" | "ALTERNANCE" | "STAGE" | undefined),
    }),
    [pagination, sortParam, search, filters]
  )

  const { data, isLoading } = useEmployees(query)
  const { data: departments } = useReferenceValues("REF_DEPARTMENT")
  const { data: ctrTypes } = useReferenceValues("REF_CTR_TYPE")

  const employees = data?.data ?? []
  const totalRows = data?.meta?.total ?? 0
  const pageCount = Math.ceil(totalRows / pagination.pageSize)

  const departmentMap = useMemo(() => {
    const map: Record<string, string> = {}
    departments?.forEach((d) => {
      map[d.refCode] = d.refLabelKey
    })
    return map
  }, [departments])

  const filterConfigs: FilterConfig[] = useMemo(
    () => [
      {
        key: "name",
        label: t("employees.filters.name") ?? "Nom",
        type: "TEXT",
      },
      {
        key: "departmentId",
        label: t("employees.filters.department") ?? "Département",
        type: "SELECT",
        options:
          departments?.map((d) => ({
            value: d.refCode,
            label: d.refLabelKey,
          })) ?? [],
      },
      {
        key: "ctrTypeId",
        label: t("employees.filters.ctrType") ?? "Type contrat",
        type: "MULTISELECT",
        options:
          ctrTypes?.map((d) => ({
            value: d.refCode,
            label: d.refLabelKey,
          })) ?? [],
      },
      {
        key: "status",
        label: t("employees.filters.status") ?? "Statut",
        type: "MULTISELECT",
        options: [
          { value: "ACTIVE", label: "Actif" },
          { value: "SUSPENDED", label: "Suspendu" },
          { value: "LEFT", label: "Parti" },
        ],
      },
    ],
    [departments, ctrTypes, t]
  )

  const handleFilterChange = useCallback(
    (key: string, value: string | string[] | undefined) => {
      setFilters((prev) => ({ ...prev, [key]: value }))
      setPagination((prev) => ({ ...prev, pageIndex: 0 }))
    },
    []
  )

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value)
    setPagination((prev) => ({ ...prev, pageIndex: 0 }))
  }, [])

  const handleExportCSV = useCallback(() => {
    const headers = [
      "Matricule",
      "Nom",
      "Prénom",
      "Département",
      "Type contrat",
      "Date début",
      "Statut",
    ]
    const rows = employees.map((e) => [
      e.employeeNumber,
      e.birthLastName ?? "",
      e.firstName,
      departmentMap[e.currentSituation?.departmentId as string] ?? "",
      e.contracts?.[0]?.ctrTypeId ?? "",
      formatDateFR(e.contracts?.[0]?.startDate as string),
      e.status,
    ])
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";"))
      .join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.setAttribute("download", "salaries.csv")
    document.body.appendChild(link)
    link.click()
    link.remove()
  }, [employees, departmentMap])

  const handleDelete = useCallback(() => {
    if (!deleteId) return
    deleteMutation.mutate(deleteId, {
      onSuccess: () => setDeleteId(null),
    })
  }, [deleteId, deleteMutation])

  const columns = useMemo<ColumnDef<Employee>[]>(
    () => [
      {
        accessorKey: "employeeNumber",
        header: t("employees.columns.number") ?? "Matricule",
        size: 120,
        cell: ({ row }) => (
          <span className="font-mono text-xs">{row.original.employeeNumber}</span>
        ),
      },
      {
        id: "fullName",
        header: t("employees.columns.fullName") ?? "Nom complet",
        accessorFn: (row) => `${row.birthLastName ?? ""} ${row.firstName}`.trim(),
        cell: ({ row }) => (
          <span className="font-medium">
            {row.original.birthLastName} {row.original.firstName}
          </span>
        ),
      },
      {
        id: "department",
        header: t("employees.columns.department") ?? "Département",
        cell: ({ row }) => {
          const deptId = row.original.currentSituation?.departmentId as string
          return (
            <span className="text-sm">
              {departmentMap[deptId] ?? deptId ?? "-"}
            </span>
          )
        },
      },
      {
        id: "ctrType",
        header: t("employees.columns.ctrType") ?? "Type contrat",
        cell: ({ row }) => {
          const type = row.original.contracts?.[0]?.ctrTypeId as string
          return <BadgeField value={type} mapName="CTR_TYPE" fallback="-" />
        },
      },
      {
        id: "startDate",
        header: t("employees.columns.startDate") ?? "Date début",
        cell: ({ row }) => {
          const date = row.original.contracts?.[0]?.startDate as string
          return <span className="text-sm">{formatDateFR(date)}</span>
        },
      },
      {
        accessorKey: "status",
        header: t("employees.columns.status") ?? "Statut",
        cell: ({ row }) => (
          <BadgeField value={row.original.status} mapName="STATUS" />
        ),
      },
      {
        id: "actions",
        header: "",
        size: 120,
        cell: ({ row }) => (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => navigate(`/rh/salaries/${row.original.employeeId}`)}
            >
              <Eye className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() =>
                navigate(`/rh/salaries/${row.original.employeeId}?mode=edit`)
              }
            >
              <Pencil className="h-4 w-4" />
            </Button>
            {canDelete() && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-danger-500 hover:text-danger-600"
                onClick={() => setDeleteId(row.original.employeeId)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        ),
      },
    ],
    [t, departmentMap, canDelete, navigate]
  )

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-primary-500">
              HiQo<span className="text-accent-500">Re</span>
            </h1>
            <span className="text-muted-foreground">|</span>
            <span className="text-sm text-muted-foreground">
              {t("employees.title") ?? "Gestion des salariés"}
            </span>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-2xl font-bold">
            {t("employees.title") ?? "Gestion des salariés"}
          </h2>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={handleExportCSV}>
              <Download className="mr-2 h-4 w-4" />
              {t("employees.export") ?? "Exporter CSV"}
            </Button>
            <Button onClick={() => navigate("/rh/salaries/new")}>
              <Plus className="mr-2 h-4 w-4" />
              {t("employees.new") ?? "Nouveau salarié"}
            </Button>
          </div>
        </div>

        <div className="mb-4">
          <FilterBar
            filters={filterConfigs}
            values={filters}
            onChange={handleFilterChange}
            searchValue={search}
            onSearchChange={handleSearchChange}
            searchPlaceholder={t("employees.search") ?? "Rechercher..."}
          />
        </div>

        <DataTable
          data={employees}
          columns={columns}
          pageCount={pageCount}
          pagination={pagination}
          sorting={sorting}
          onPaginationChange={setPagination}
          onSortingChange={setSorting}
          isLoading={isLoading}
          totalRows={totalRows}
          onRowDoubleClick={(row) =>
            navigate(`/rh/salaries/${row.employeeId}`)
          }
        />
      </main>

      <Dialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("employees.deleteTitle") ?? "Confirmer la suppression"}</DialogTitle>
            <DialogDescription>
              {t("employees.deleteDesc") ??
                "Cette action est irréversible. Le salarié sera marqué comme parti et ses contrats actifs seront résiliés."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>
              {t("common.cancel") ?? "Annuler"}
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending
                ? t("common.deleting") ?? "Suppression..."
                : t("common.delete") ?? "Supprimer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
