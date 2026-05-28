import { useState, useMemo } from "react"
import { useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { format } from "date-fns"
import {
  Users,
  UserPlus,
  UserMinus,
  TrendingUp,
  LogOut,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react"
import { useAuthStore } from "@/stores/auth.store"
import { useDashboardRh } from "@/api/dashboard.api"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { BadgeField } from "@/components/common/BadgeField"
import { DarkModeToggle } from "@/components/common/DarkModeToggle"
import { formatDateFR } from "@/lib/date-utils"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts"

const COLORS = ["#1B3A6B", "#2E86C1", "#E8B339", "#28A745", "#DC3545"]

function KPICard({
  title,
  value,
  previous,
  icon,
  isPercentage,
  isLoading,
}: {
  title: string
  value: number
  previous?: number
  icon: React.ReactNode
  isPercentage?: boolean
  isLoading?: boolean
}) {
  // FIX: page blanche - protéger contre NaN/Infinity
  const safeValue = Number.isFinite(value) ? value : 0

  const trend = useMemo(() => {
    if (previous === undefined || !Number.isFinite(previous) || previous === 0) return null
    const diff = safeValue - previous
    if (!Number.isFinite(diff)) return null
    const pct = ((diff / previous) * 100).toFixed(1)
    return { diff, pct, up: diff >= 0 }
  }, [safeValue, previous])

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <div className="h-8 w-8 rounded-md bg-primary-50 p-1.5 text-primary-500">
          {icon}
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-8 w-16" />
        ) : (
          <div className="text-2xl font-bold">
            {isPercentage ? `${safeValue.toFixed(1)}%` : safeValue}
          </div>
        )}
        {trend && !isLoading && (
          <div
            className={`mt-1 flex items-center text-xs ${
              trend.up ? "text-success-500" : "text-danger-500"
            }`}
          >
            {trend.up ? (
              <ArrowUpRight className="mr-1 h-3 w-3" />
            ) : (
              <ArrowDownRight className="mr-1 h-3 w-3" />
            )}
            <span>{trend.pct}% vs mois préc.</span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default function DashboardPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { user, logout } = useAuthStore()

  const [period, setPeriod] = useState(() =>
    format(new Date(), "yyyy-MM")
  )

  const { data: dashboard, isLoading } = useDashboardRh(period)

  const kpiData = dashboard?.kpis

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-primary-500">
              HiQo<span className="text-accent-500">Re</span>
            </h1>
            <span className="text-muted-foreground">|</span>
            <span className="text-sm text-muted-foreground">
              {t("dashboard.title")}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <input
              type="month"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            />
            <span className="text-sm text-muted-foreground hidden sm:inline">
              {user?.firstName} {user?.lastName}
            </span>
            <DarkModeToggle />
            <Button variant="ghost" size="sm" onClick={() => logout()}>
              <LogOut className="h-4 w-4 mr-2" />
              {t("common.logout")}
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="mb-6 flex gap-2">
          <Button variant="outline" onClick={() => navigate("/rh/salaries")}>
            <Users className="mr-2 h-4 w-4" />
            {t("dashboard.employees") ?? "Gestion des salariés"}
          </Button>
        </div>

        <h2 className="text-2xl font-bold mb-6">{t("dashboard.title")}</h2>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <KPICard
            title={t("dashboard.kpi.total") ?? "Effectif total"}
            value={kpiData?.totalActive ?? 0}
            icon={<Users className="h-4 w-4" />}
            isLoading={isLoading}
          />
          <KPICard
            title={t("dashboard.kpi.newHires") ?? "Entrées du mois"}
            value={kpiData?.hiresInPeriod ?? 0}
            icon={<UserPlus className="h-4 w-4" />}
            isLoading={isLoading}
          />
          <KPICard
            title={t("dashboard.kpi.departures") ?? "Sorties du mois"}
            value={kpiData?.exitsInPeriod ?? 0}
            icon={<UserMinus className="h-4 w-4" />}
            isLoading={isLoading}
          />
          <KPICard
            title={t("dashboard.kpi.turnover") ?? "Taux turnover"}
            value={kpiData?.turnoverRate ?? 0}
            icon={<TrendingUp className="h-4 w-4" />}
            isPercentage
            isLoading={isLoading}
          />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {t("dashboard.charts.byDepartment") ?? "Répartition par département"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-64 w-full" />
              ) : (
                <ResponsiveContainer width="100%" height={256}>
                  <BarChart data={dashboard?.effectifByDepartment ?? []}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis
                      dataKey="departmentLabel"
                      tick={{ fontSize: 12 }}
                      interval={0}
                      angle={-30}
                      textAnchor="end"
                      height={60}
                    />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        borderColor: "hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                    />
                    <Bar dataKey="total" fill="#1B3A6B" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {t("dashboard.charts.byContractType") ?? "Répartition par type de contrat"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-64 w-full" />
              ) : (
                <ResponsiveContainer width="100%" height={256}>
                  <PieChart>
                    <Pie
                      data={dashboard?.effectifByContractType ?? []}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={4}
                      dataKey="total"
                      nameKey="ctrTypeId"
                      label={(props) =>
                        `${(props as unknown as Record<string, string>).ctrTypeId}: ${(props as unknown as Record<string, number>).total}`
                      }
                    >
                      {(dashboard?.effectifByContractType ?? []).map((_, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        borderColor: "hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Tables */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {t("dashboard.tables.recentHires") ?? "Dernières embauches"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-8 w-full" />
                  <Skeleton className="h-8 w-full" />
                  <Skeleton className="h-8 w-full" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-muted">
                      <tr>
                        <th className="px-3 py-2 text-left">{t("dashboard.tables.name") ?? "Nom"}</th>
                        <th className="px-3 py-2 text-left">{t("dashboard.tables.position") ?? "Poste"}</th>
                        <th className="px-3 py-2 text-left">{t("dashboard.tables.date") ?? "Date"}</th>
                        <th className="px-3 py-2 text-left">{t("dashboard.tables.dept") ?? "Dépt"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(dashboard?.recentHires ?? []).length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-3 py-4 text-center text-muted-foreground">
                            Aucune embauche récente
                          </td>
                        </tr>
                      ) : (
                        dashboard?.recentHires.map((h) => (
                          <tr
                            key={h.employeeId}
                            className="border-t hover:bg-muted/50 cursor-pointer"
                            onClick={() => navigate(`/rh/salaries/${h.employeeId}`)}
                          >
                            <td className="px-3 py-2 font-medium">{h.firstName} {h.usageLastName}</td>
                            <td className="px-3 py-2 text-muted-foreground">-</td>
                            <td className="px-3 py-2">{formatDateFR(h.startDate)}</td>
                            <td className="px-3 py-2 text-muted-foreground">-</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {t("dashboard.tables.upcomingEnds") ?? "Fins de CDD à venir (30j)"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-8 w-full" />
                  <Skeleton className="h-8 w-full" />
                  <Skeleton className="h-8 w-full" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-muted">
                      <tr>
                        <th className="px-3 py-2 text-left">{t("dashboard.tables.name") ?? "Nom"}</th>
                        <th className="px-3 py-2 text-left">{t("dashboard.tables.endDate") ?? "Fin"}</th>
                        <th className="px-3 py-2 text-left">{t("dashboard.tables.type") ?? "Type"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(dashboard?.upcomingEndDates ?? []).length === 0 ? (
                        <tr>
                          <td colSpan={3} className="px-3 py-4 text-center text-muted-foreground">
                            Aucune fin de CDD à venir
                          </td>
                        </tr>
                      ) : (
                        dashboard?.upcomingEndDates.map((e) => (
                          <tr
                            key={e.employeeId}
                            className="border-t hover:bg-muted/50 cursor-pointer"
                            onClick={() => navigate(`/rh/salaries/${e.employeeId}`)}
                          >
                            <td className="px-3 py-2 font-medium">{e.firstName} {e.usageLastName}</td>
                            <td className="px-3 py-2">{formatDateFR(e.expectedEndDate)}</td>
                            <td className="px-3 py-2">
                              <BadgeField value={e.ctrTypeId} mapName="CTR_TYPE" />
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
