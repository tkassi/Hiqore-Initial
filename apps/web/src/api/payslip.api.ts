import { toast } from "sonner"
import { apiClient } from "./client"
import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"
import type {
  PayslipListQuery,
  PayslipCreateInput,
  PayslipUpdateInput,
  PayslipSimulateInput,
} from "@hiqore/shared-types"

export interface PayslipLine {
  id: string
  code: string
  labelKey: string
  type: "GAIN" | "DEDUCTION" | "CONTRIBUTION_SAL" | "CONTRIBUTION_PAT" | "TAX" | "BASE"
  base?: number
  rate?: number
  amount: number
  order: number
}

export interface Payslip {
  payslipId: string
  employeeId: string
  contractId: string
  month: number
  year: number
  period: string
  status: "DRAFT" | "VALIDATED" | "SENT" | "PAID"
  baseSalary: string
  activityRate: string
  grossSalary: string
  taxableNet: string | null
  netPay: string | null
  totalDeductions: string | null
  totalEmployer: string | null
  taxWithheld: string | null
  lines: PayslipLine[]
  calculationLog: Record<string, unknown> | null
  generatedAt: string
  validatedAt: string | null
  validatedBy: string | null
  sentAt: string | null
  paidAt: string | null
  tenantId: string
  createdAt: string
  createdBy: string | null
  updatedAt: string
  updatedBy: string | null
  employee?: {
    employeeId: string
    employeeNumber: string
    firstName: string
    birthLastName: string | null
    photoUrl: string | null
  }
}

export interface PayslipCalculationResult {
  lines: PayslipLine[]
  grossSalary: number
  totalDeductions: number
  totalEmployer: number
  taxableNet: number
  taxWithheld: number
  netPay: number
  calculationLog: Array<Record<string, unknown>>
  baseSalary: number
  activityRate: number
  contractId: string
  situationId?: string | null
}

export interface PayslipRule {
  ruleId?: string
  countryCode: string
  name: string
  nameKey: string
  type: "BASE" | "GAIN" | "DEDUCTION" | "CONTRIBUTION_SAL" | "CONTRIBUTION_PAT" | "TAX" | "NET"
  condition: string | null
  formula: string
  baseRef: string | null
  rate: string | null
  ceiling: string | null
  floor: string | null
  isEmployer: boolean
  priority: number
  active: boolean
}

export interface ContributionRate {
  contribId?: string
  countryCode: string
  year: number
  label: string
  labelKey: string
  type: "SALARIAL" | "PATRONAL" | "BOTH"
  rate: string
  ceiling: string | null
  baseRef: string
  legalRef: string | null
  effectiveDate: string
  endDate: string | null
}

export interface PaginatedPayslips {
  data: Payslip[]
  meta: {
    page: number
    pageSize: number
    total: number
  }
}

function buildQueryString(query: Record<string, unknown>) {
  const params = new URLSearchParams()
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value))
    }
  })
  return params.toString()
}

export async function getPayslips(query: PayslipListQuery) {
  const qs = buildQueryString(query as Record<string, unknown>)
  return apiClient<PaginatedPayslips>(`/api/paie/bulletins?${qs}`)
}

export async function getPayslip(id: string) {
  return apiClient<Payslip>(`/api/paie/bulletins/${id}`)
}

export async function generatePayslip(data: PayslipCreateInput) {
  return apiClient<Payslip>(`/api/paie/bulletins`, {
    method: "POST",
    body: JSON.stringify(data),
  })
}

export async function updatePayslip(id: string, data: PayslipUpdateInput) {
  return apiClient<Payslip>(`/api/paie/bulletins/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  })
}

export async function validatePayslip(id: string) {
  return apiClient<Payslip>(`/api/paie/bulletins/${id}/validate`, {
    method: "POST",
  })
}

export async function sendPayslip(id: string) {
  return apiClient<Payslip>(`/api/paie/bulletins/${id}/send`, {
    method: "POST",
  })
}

export async function payPayslip(id: string) {
  return apiClient<Payslip>(`/api/paie/bulletins/${id}/pay`, {
    method: "POST",
  })
}

export async function regeneratePayslip(id: string) {
  return apiClient<Payslip>(`/api/paie/bulletins/${id}/regenerate`, {
    method: "POST",
  })
}

export async function simulatePayslip(data: PayslipSimulateInput) {
  return apiClient<PayslipCalculationResult>(`/api/paie/bulletins/simulate`, {
    method: "POST",
    body: JSON.stringify(data),
  })
}

export async function deletePayslip(id: string) {
  return apiClient<void>(`/api/paie/bulletins/${id}`, {
    method: "DELETE",
  })
}

export async function exportPayslipPDF(id: string) {
  return apiClient<Blob>(`/api/paie/bulletins/${id}/export/pdf`, {
    method: "GET",
  })
}

export async function getRules(countryCode: string) {
  return apiClient<PayslipRule[]>(`/api/paie/regles?country=${encodeURIComponent(countryCode)}`)
}

export async function updateRules(countryCode: string, rules: PayslipRule[]) {
  return apiClient<PayslipRule[]>(`/api/paie/regles?country=${encodeURIComponent(countryCode)}`, {
    method: "PUT",
    body: JSON.stringify(rules),
  })
}

export async function getContributions(params: { countryCode?: string; year?: number }) {
  const qs = buildQueryString(params)
  return apiClient<ContributionRate[]>(`/api/paie/cotisations?${qs}`)
}

export async function getEmployeePayslipHistory(employeeId: string) {
  return apiClient<Payslip[]>(`/api/paie/employees/${employeeId}/history`)
}

// TanStack Query hooks

export function usePayslips(query: PayslipListQuery) {
  return useQuery({
    queryKey: ["payslips", query],
    queryFn: () => getPayslips(query),
  })
}

export function usePayslip(id: string | undefined) {
  return useQuery({
    queryKey: ["payslip", id],
    queryFn: () => getPayslip(id!),
    enabled: !!id,
  })
}

export function useGeneratePayslip() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: generatePayslip,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payslips"] })
      toast.success("Bulletin généré avec succès")
    },
    onError: (err: Error) => {
      toast.error(err.message || "Erreur lors de la génération")
    },
  })
}

export function useUpdatePayslip() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: PayslipUpdateInput }) => updatePayslip(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["payslips"] })
      queryClient.invalidateQueries({ queryKey: ["payslip", variables.id] })
      toast.success("Bulletin mis à jour avec succès")
    },
    onError: (err: Error) => {
      toast.error(err.message || "Erreur lors de la mise à jour")
    },
  })
}

export function useValidatePayslip() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: validatePayslip,
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ["payslips"] })
      queryClient.invalidateQueries({ queryKey: ["payslip", id] })
      toast.success("Bulletin validé avec succès")
    },
    onError: (err: Error) => {
      toast.error(err.message || "Erreur lors de la validation")
    },
  })
}

export function useSendPayslip() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: sendPayslip,
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ["payslips"] })
      queryClient.invalidateQueries({ queryKey: ["payslip", id] })
      toast.success("Bulletin envoyé avec succès")
    },
    onError: (err: Error) => {
      toast.error(err.message || "Erreur lors de l'envoi")
    },
  })
}

export function usePayPayslip() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: payPayslip,
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ["payslips"] })
      queryClient.invalidateQueries({ queryKey: ["payslip", id] })
      toast.success("Bulletin marqué comme payé")
    },
    onError: (err: Error) => {
      toast.error(err.message || "Erreur lors du paiement")
    },
  })
}

export function useRegeneratePayslip() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: regeneratePayslip,
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ["payslip", id] })
      toast.success("Bulletin recalculé avec succès")
    },
    onError: (err: Error) => {
      toast.error(err.message || "Erreur lors du recalcul")
    },
  })
}

export function useSimulatePayslip() {
  return useMutation({
    mutationFn: simulatePayslip,
    onError: (err: Error) => {
      toast.error(err.message || "Erreur lors de la simulation")
    },
  })
}

export function useDeletePayslip() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deletePayslip,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payslips"] })
      toast.success("Bulletin supprimé avec succès")
    },
    onError: (err: Error) => {
      toast.error(err.message || "Erreur lors de la suppression")
    },
  })
}

export function useRules(countryCode: string) {
  return useQuery({
    queryKey: ["payslip-rules", countryCode],
    queryFn: () => getRules(countryCode),
    enabled: !!countryCode,
  })
}

export function useUpdateRules() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ countryCode, rules }: { countryCode: string; rules: PayslipRule[] }) =>
      updateRules(countryCode, rules),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["payslip-rules", variables.countryCode] })
      toast.success("Règles sauvegardées avec succès")
    },
    onError: (err: Error) => {
      toast.error(err.message || "Erreur lors de la sauvegarde")
    },
  })
}

export function useContributions(params: { countryCode?: string; year?: number }) {
  return useQuery({
    queryKey: ["contributions", params],
    queryFn: () => getContributions(params),
  })
}

export function useEmployeePayslipHistory(employeeId: string | undefined) {
  return useQuery({
    queryKey: ["employee-payslip-history", employeeId],
    queryFn: () => getEmployeePayslipHistory(employeeId!),
    enabled: !!employeeId,
  })
}
