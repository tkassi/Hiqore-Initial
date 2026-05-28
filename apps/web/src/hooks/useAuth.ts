import { useAuthStore } from "@/stores/auth.store"

const ROLE_HIERARCHY: Record<string, number> = {
  ADMIN: 100,
  DRH: 80,
  RH_MANAGER: 60,
  RH_GESTIONNAIRE: 40,
  MANAGER: 20,
  EMPLOYEE: 10,
}

export function useAuth() {
  const { user, isAuthenticated, isHydrated } = useAuthStore()

  const isAdmin = () => user?.role === "ADMIN"
  const hasRole = (...roles: string[]) => !!user && roles.includes(user.role)
  const canAccess = (minRole: string) => {
    const userLevel = ROLE_HIERARCHY[user?.role ?? ""] ?? 0
    const minLevel = ROLE_HIERARCHY[minRole] ?? 0
    return userLevel >= minLevel
  }

  return { user, isAuthenticated, isHydrated, isAdmin, hasRole, canAccess }
}
