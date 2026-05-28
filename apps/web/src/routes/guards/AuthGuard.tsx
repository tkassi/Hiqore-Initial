import { Navigate, Outlet, useLocation } from "react-router-dom"
import { useAuthStore } from "@/stores/auth.store"
import { useEffect } from "react"
import { getMe } from "@/api/auth.api"

export default function AuthGuard() {
  const { isAuthenticated, accessToken, isHydrated } = useAuthStore()
  const location = useLocation()

  useEffect(() => {
    async function hydrate() {
      const state = useAuthStore.getState()
      if (state.accessToken && !state.user && !state.requiresMfa) {
        try {
          const profile = await getMe()
          useAuthStore.setState({
            user: profile,
            isAuthenticated: true,
            tenantId: profile.tenantId,
          })
        } catch {
          await state.logout()
        }
      }
    }
    if (isHydrated) {
      hydrate()
    }
  }, [isHydrated])

  // FIX: page blanche - jamais rendre null ou undefined pendant l'hydratation
  if (!isHydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#1B3A6B] to-[#0F2440]">
        <div className="animate-spin h-8 w-8 border-4 border-white border-t-transparent rounded-full" />
      </div>
    )
  }

  if (!isAuthenticated && !accessToken) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return <Outlet />
}
