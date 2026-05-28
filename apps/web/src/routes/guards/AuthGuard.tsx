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
          // Validate token is not expired before calling getMe()
          const tokenParts = state.accessToken.split(".")
          if (tokenParts.length === 3) {
            try {
              const payload = JSON.parse(atob(tokenParts[1]))
              // Validate exp claim exists and is valid
              if (payload.exp && typeof payload.exp === "number") {
                const exp = payload.exp * 1000
                // If token is expired or expiring soon (within 5 minutes), try refresh first
                if (Date.now() >= exp - 300000) {
                  // Token is expired or expiring soon, refresh it
                  await state.refresh()
                }
              } else {
                // Missing or invalid exp claim - try refresh anyway
                await state.refresh()
              }
            } catch {
              // If payload parsing fails, continue with getMe - apiClient will handle it
            }
          }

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
