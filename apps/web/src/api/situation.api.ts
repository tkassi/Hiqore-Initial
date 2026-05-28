import { toast } from "sonner"
import { apiClient } from "./client"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import type { SituationCreateInput } from "@hiqore/shared-types"

export interface Situation {
  sitId: string
  ctrId: string
  employeeId: string
  effectiveDate: string
  endDate: string | null
  version: number
  jobPositionId: string | null
  departmentId: string | null
  serviceId: string | null
  teamId: string | null
  managerEmployeeId: string | null
  workLocationId: string | null
  baseSalary: string | null
  seniorityBonus: string | null
  grossTotal: string | null
  workTimeTypeId: "FULL" | "PART" | null
  activityRate: string | null
  weeklyHours: string | null
  reasonId: string | null
  statusId: string
  comments: string | null
  isCurrent: boolean
  wfStatus: string | null
  tenantId: string
}

export async function getSituations(contractId: string) {
  return apiClient<Situation[]>(`/api/rh/contracts/${contractId}/situations`)
}

export async function getCurrentSituation(contractId: string) {
  return apiClient<Situation>(`/api/rh/contracts/${contractId}/situations/current`)
}

export async function createSituation(
  contractId: string,
  data: SituationCreateInput
) {
  return apiClient<Situation>(`/api/rh/contracts/${contractId}/situations`, {
    method: "POST",
    body: JSON.stringify(data),
  })
}

export function useSituations(contractId: string | undefined) {
  return useQuery({
    queryKey: ["situations", contractId],
    queryFn: () => getSituations(contractId!),
    enabled: !!contractId,
  })
}

export function useCurrentSituation(contractId: string | undefined) {
  return useQuery({
    queryKey: ["situations", contractId, "current"],
    queryFn: () => getCurrentSituation(contractId!),
    enabled: !!contractId,
  })
}

export function useCreateSituation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      contractId,
      data,
    }: {
      contractId: string
      data: SituationCreateInput
    }) => createSituation(contractId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["situations", variables.contractId],
      })
      toast.success("Situation créée avec succès")
    },
    onError: (err: Error) => {
      toast.error(err.message || "Erreur lors de la création de la situation")
    },
  })
}
