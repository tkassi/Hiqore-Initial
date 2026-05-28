import { apiClient } from "./client"
import { useQuery } from "@tanstack/react-query"

export interface RefValue {
  refId: string
  refTableId: string
  refCode: string
  refLabelKey: string
  refLabelSkey: string
  refParentId: string | null
  refOrder: number | null
  refMetadata: Record<string, unknown> | null
  refActive: boolean
}

export async function getReferenceValues(tableId: string) {
  return apiClient<RefValue[]>(`/api/ref/${tableId}`)
}

export function useReferenceValues(tableId: string) {
  return useQuery({
    queryKey: ["reference", tableId],
    queryFn: () => getReferenceValues(tableId),
    enabled: !!tableId,
  })
}
