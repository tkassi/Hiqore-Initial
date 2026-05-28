import { useAuthStore } from "@/stores/auth.store"
import { useQuery } from "@tanstack/react-query"
import { apiClient } from "@/api/client"

interface ScreenConfig {
  screenId: string
  screenName: string
  fields: {
    name: string
    visible: boolean
    editable: boolean
    required: boolean
    masked: boolean
  }[]
  customFields: {
    code: string
    label: string
    type: string
  }[]
}

export function useScreenConfig(screenName: string) {
  const { tenantId } = useAuthStore()

  const { data: config, isLoading } = useQuery<ScreenConfig | null>({
    queryKey: ["screenConfig", tenantId, screenName],
    queryFn: async () => {
      if (!tenantId) return null
      try {
        return await apiClient<ScreenConfig>(
          `/api/config/screens/${screenName}?tenantId=${tenantId}`
        )
      } catch {
        return null
      }
    },
    staleTime: 1000 * 60 * 10, // 10 minutes
  })

  const getFieldConfig = (fieldName: string) => {
    return (
      config?.fields.find((f) => f.name === fieldName) || {
        visible: true,
        editable: true,
        required: false,
        masked: false,
      }
    )
  }

  return {
    config,
    isLoading,
    getFieldConfig,
    customFields: config?.customFields ?? [],
  }
}
