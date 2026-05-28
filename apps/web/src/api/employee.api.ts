import { toast } from "sonner"
import { apiClient } from "./client"
import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"
import type {
  EmployeeListQuery,
  EmployeeCreateInput,
  EmployeeUpdateInput,
} from "@hiqore/shared-types"

export interface Employee {
  employeeId: string
  employeeNumber: string
  socialSecurityNr: string | null
  birthLastName: string | null
  usageLastName: string
  firstName: string
  commonFirstName: string | null
  gender: string | null
  birthDate: string | null
  birthPlace: string | null
  birthDeptCode: string | null
  birthCountryId: string | null
  nationalityId: string | null
  nationality2Id: string | null
  maritalStatus: string | null
  nbChildren: number | null
  addrStreet: string | null
  addrComplement: string | null
  addrZipCode: string | null
  addrCity: string | null
  addrCountryId: string | null
  phoneWork: string | null
  phonePersonal: string | null
  emailWork: string | null
  emailPersonal: string | null
  photoUrl: string | null
  disabilityFlag: boolean | null
  disabilityDate: string | null
  preferredLangId: string | null
  status: "ACTIVE" | "SUSPENDED" | "LEFT"
  tenantId: string
  createdAt: string
  updatedAt: string
  // Optional related data (may be present in some responses or fetched separately)
  contracts?: Record<string, unknown>[]
  situations?: Record<string, unknown>[]
  currentSituation?: Record<string, unknown> | null
}

export interface EmployeeDetail extends Employee {
  contracts: Record<string, unknown>[]
  situations: Record<string, unknown>[]
  currentSituation: Record<string, unknown> | null
}

export interface PaginatedEmployees {
  data: Employee[]
  meta: {
    page: number
    pageSize: number
    total: number
  }
}

function buildQueryString(query: EmployeeListQuery) {
  const params = new URLSearchParams()
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value))
    }
  })
  return params.toString()
}

export async function getEmployees(query: EmployeeListQuery) {
  const qs = buildQueryString(query)
  return apiClient<PaginatedEmployees>(`/api/rh/salaries?${qs}`)
}

export async function getEmployee(id: string) {
  return apiClient<EmployeeDetail>(`/api/rh/salaries/${id}`)
}

export async function createEmployee(data: EmployeeCreateInput) {
  return apiClient<Employee>(`/api/rh/salaries`, {
    method: "POST",
    body: JSON.stringify(data),
  })
}

export async function updateEmployee(id: string, data: EmployeeUpdateInput) {
  return apiClient<Employee>(`/api/rh/salaries/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  })
}

export async function deleteEmployee(id: string) {
  return apiClient<void>(`/api/rh/salaries/${id}`, {
    method: "DELETE",
  })
}

export function useEmployees(query: EmployeeListQuery) {
  return useQuery({
    queryKey: ["employees", query],
    queryFn: () => getEmployees(query),
  })
}

export function useEmployee(id: string | undefined) {
  return useQuery({
    queryKey: ["employee", id],
    queryFn: () => getEmployee(id!),
    enabled: !!id,
  })
}

export function useCreateEmployee() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createEmployee,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] })
      toast.success("Salarié créé avec succès")
    },
    onError: (err: Error) => {
      toast.error(err.message || "Erreur lors de la création")
    },
  })
}

export function useUpdateEmployee() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: EmployeeUpdateInput }) =>
      updateEmployee(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["employees"] })
      queryClient.invalidateQueries({ queryKey: ["employee", variables.id] })
      toast.success("Salarié mis à jour avec succès")
    },
    onError: (err: Error) => {
      toast.error(err.message || "Erreur lors de la mise à jour")
    },
  })
}

export function useDeleteEmployee() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteEmployee,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] })
      toast.success("Salarié supprimé avec succès")
    },
    onError: (err: Error) => {
      toast.error(err.message || "Erreur lors de la suppression")
    },
  })
}
