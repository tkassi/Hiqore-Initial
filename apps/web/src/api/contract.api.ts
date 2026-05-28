import { toast } from "sonner"
import { apiClient } from "./client"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import type { ContractCreateInput, ContractUpdateInput } from "@hiqore/shared-types"

export interface Contract {
  contractId: string
  employeeId: string
  ctrNumber: string | null
  companyId: string | null
  establishmentId: string | null
  ctrTypeId: "CDI" | "CDD" | "ALTERNANCE" | "STAGE"
  ctrReasonId: string | null
  startDate: string
  expectedEndDate: string | null
  seniorityDate: string | null
  trialPeriodEnd: string | null
  workTimeTypeId: "FULL" | "PART"
  activityRate: string | null
  weeklyHours: string | null
  categoryId: "Cadre" | "Non-cadre" | "TAM" | null
  qualificationId: string | null
  jobPositionId: string | null
  baseSalary: string | null
  currencyId: string | null
  paymentMethodId: string | null
  iban: string | null
  bic: string | null
  workLocationId: string | null
  remoteWorkFlag: boolean | null
  remoteWorkDays: number | null
  ctrStatus: "ACT" | "SUS" | "TERM" | "ARCH"
  ctrJsonExt: Record<string, unknown> | null
  tenantId: string
  wfStatus: string | null
  createdAt: string
  updatedAt: string
}

export async function getContracts(employeeId: string) {
  return apiClient<Contract[]>(`/api/rh/salaries/${employeeId}/contracts`)
}

export async function createContract(data: ContractCreateInput) {
  return apiClient<Contract>(`/api/rh/contracts`, {
    method: "POST",
    body: JSON.stringify(data),
  })
}

export async function updateContract(id: string, data: ContractUpdateInput) {
  return apiClient<Contract>(`/api/rh/contracts/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  })
}

export function useContracts(employeeId: string | undefined) {
  return useQuery({
    queryKey: ["contracts", employeeId],
    queryFn: () => getContracts(employeeId!),
    enabled: !!employeeId,
  })
}

export function useCreateContract() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createContract,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["contracts", variables.employeeId],
      })
      queryClient.invalidateQueries({
        queryKey: ["employee", variables.employeeId],
      })
      toast.success("Contrat créé avec succès")
    },
    onError: (err: Error) => {
      toast.error(err.message || "Erreur lors de la création du contrat")
    },
  })
}

export function useUpdateContract() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: ContractUpdateInput }) =>
      updateContract(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contracts"] })
      queryClient.invalidateQueries({ queryKey: ["employee"] })
    },
  })
}
