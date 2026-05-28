import { apiClient } from "./client"
import { useQuery } from "@tanstack/react-query"

export interface TenantField {
  fieldId: string
  tenantId: string
  entity: "CONTRACT" | "SITUATION"
  fieldName: string
  fieldType: "TEXT" | "NUMBER" | "DATE" | "SELECT" | "BOOLEAN"
  validationRules: Record<string, unknown>
  refTableId: string | null
  fieldOrder: number | null
  active: boolean
}

export async function getTenantFields(entity: "CONTRACT" | "SITUATION") {
  return apiClient<TenantField[]>(`/api/meta/tenant-fields?entity=${entity}`)
}

export function useTenantFields(entity: "CONTRACT" | "SITUATION") {
  return useQuery({
    queryKey: ["tenant-fields", entity],
    queryFn: () => getTenantFields(entity),
    enabled: !!entity,
  })
}
