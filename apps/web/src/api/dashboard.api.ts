import { apiClient } from "./client"
import { useQuery } from "@tanstack/react-query"

export interface DashboardKPIs {
  totalActive: number
  hiresInPeriod: number
  exitsInPeriod: number
  turnoverRate: number
  period: string
}

export interface EffectifByDepartment {
  departmentId: string | null
  departmentLabel: string | null
  total: number
}

export interface EffectifByContractType {
  ctrTypeId: string
  total: number
}

export interface RecentHire {
  contractId: string
  employeeId: string
  firstName: string
  usageLastName: string
  startDate: string
  ctrTypeId: string
}

export interface UpcomingEndDate {
  contractId: string
  employeeId: string
  firstName: string
  usageLastName: string
  expectedEndDate: string
  ctrTypeId: string
}

export interface DashboardRhResponse {
  kpis: DashboardKPIs
  effectifByDepartment: EffectifByDepartment[]
  effectifByContractType: EffectifByContractType[]
  recentHires: RecentHire[]
  upcomingEndDates: UpcomingEndDate[]
  period: string
}

export async function getDashboardRh(period?: string) {
  const qs = period ? `?period=${period}` : ""
  return apiClient<DashboardRhResponse>(`/api/dashboard/rh${qs}`)
}

export function useDashboardRh(period?: string) {
  return useQuery({
    queryKey: ["dashboard", "rh", period],
    queryFn: () => getDashboardRh(period),
    staleTime: 5 * 60 * 1000,
  })
}
