import { toast } from "sonner"
import { apiClient } from "./client"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"

export interface WorkflowInstance {
  id: string
  wfCode: string
  entityType: string
  entityId: string
  currentStep: string | null
  status: "PENDING" | "COMPLETED" | "REJECTED"
  configSnapshot: Record<string, unknown>
  tenantId: string
  createdBy: string
  updatedBy: string
  createdAt: string
  updatedAt: string
}

export interface WorkflowStep {
  id: string
  instanceId: string
  stepId: string
  stepLabel: string
  actorId: string | null
  actorRole: string | null
  action: "APPROVE" | "REJECT" | "SUBMIT" | "SIGN" | "ASK_INFO" | null
  comment: string | null
  status: string
  dueDate: string | null
  completedAt: string | null
  tenantId: string
}

export interface WorkflowPendingItem {
  instance: WorkflowInstance
  step: WorkflowStep
}

export interface WorkflowActionBody {
  instanceId: string
  stepId: string
  action: "APPROVE" | "REJECT" | "SUBMIT" | "SIGN" | "ASK_INFO"
  comment?: string
}

export interface WorkflowActionResult {
  instanceId: string
  currentStep: string
  status: "PENDING" | "COMPLETED"
}

export async function getPendingWorkflows() {
  return apiClient<WorkflowPendingItem[]>("/api/workflows/pending")
}

export async function executeWorkflowAction(body: WorkflowActionBody) {
  return apiClient<WorkflowActionResult>("/api/workflows/action", {
    method: "POST",
    body: JSON.stringify(body),
  })
}

export function usePendingWorkflows() {
  return useQuery({
    queryKey: ["workflows", "pending"],
    queryFn: getPendingWorkflows,
    refetchInterval: 30000, // polling every 30s
  })
}

export function useWorkflowAction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: executeWorkflowAction,
    onSuccess: () => {
      // Invalidate workflow-related queries
      queryClient.invalidateQueries({ queryKey: ["workflows"] })
      queryClient.invalidateQueries({ queryKey: ["contracts"] })
      queryClient.invalidateQueries({ queryKey: ["employee"] })

      // Invalidate dependent queries that may be affected by workflow status changes
      // Workflow actions can affect salary situations and payslips
      queryClient.invalidateQueries({ queryKey: ["situations"] })
      queryClient.invalidateQueries({ queryKey: ["payslips"] })
      queryClient.invalidateQueries({ queryKey: ["employee-payslip-history"] })

      toast.success("Action workflow exécutée avec succès")
    },
    onError: (err: Error) => {
      toast.error(err.message || "Erreur lors de l'action workflow")
    },
  })
}

export function useWorkflowForContract(contractId?: string) {
  const { data: pending, isLoading } = usePendingWorkflows()
  const item = pending?.find((w) => w.instance.entityId === contractId)
  return { workflow: item, isLoading }
}
