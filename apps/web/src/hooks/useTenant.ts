import { useAuthStore } from "@/stores/auth.store"

export function useTenant() {
  const { tenantId } = useAuthStore()
  return { tenantId }
}
