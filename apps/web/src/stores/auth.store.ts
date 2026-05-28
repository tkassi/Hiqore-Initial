import { create } from "zustand"
import { persist } from "zustand/middleware"
import {
  login as apiLogin,
  verifyMfa as apiVerifyMfa,
  refreshToken as apiRefreshToken,
  getMe,
  logout as apiLogout,
} from "@/api/auth.api"
import type { UserProfileSchema } from "@hiqore/shared-types"
import type { z } from "zod"

type User = z.infer<typeof UserProfileSchema>

interface AuthState {
  user: User | null
  accessToken: string | null
  refreshToken: string | null
  isAuthenticated: boolean
  requiresMfa: boolean
  isLoading: boolean
  tenantId: string | null
  tempToken: string | null
  mfaError: string | null
  loginError: string | null
  isHydrated: boolean
}

interface AuthActions {
  login: (email: string, password: string, tenantId?: string) => Promise<void>
  verifyMfa: (tempToken: string, code: string) => Promise<void>
  logout: () => Promise<void>
  refresh: () => Promise<void>
  setTokens: (access: string, refresh: string) => void
  clearErrors: () => void
  setHasHydrated: (value: boolean) => void
}

export const useAuthStore = create<AuthState & AuthActions>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      requiresMfa: false,
      isLoading: false,
      tenantId: null,
      tempToken: null,
      mfaError: null,
      loginError: null,
      isHydrated: false,

      login: async (email, password, tenantId) => {
        set({ isLoading: true, loginError: null, requiresMfa: false, tempToken: null })
        try {
          const result = await apiLogin({ email, password, tenantId })
          if ("requiresMfa" in result && result.requiresMfa) {
            set({
              requiresMfa: true,
              tempToken: result.tempToken,
              isLoading: false,
              tenantId: tenantId || null,
            })
          } else {
            // Set tokens first so getMe can use them
            set({
              accessToken: result.accessToken,
              refreshToken: result.refreshToken,
              tenantId: result.user.tenantId,
            })
            // Fetch full profile after login
            const profile = await getMe()
            set({
              isAuthenticated: true,
              user: profile,
              isLoading: false,
              requiresMfa: false,
              tempToken: null,
            })
          }
        } catch (err) {
          const message = err instanceof Error ? err.message : "Erreur de connexion"
          set({ loginError: message, isLoading: false })
          throw err
        }
      },

      verifyMfa: async (tempToken, code) => {
        set({ isLoading: true, mfaError: null })
        try {
          const result = await apiVerifyMfa(tempToken, code)
          // Set tokens first so getMe can use them
          set({
            accessToken: result.accessToken,
            refreshToken: result.refreshToken,
          })
          // Fetch user profile after MFA
          const profile = await getMe()
          set({
            isAuthenticated: true,
            user: profile,
            tenantId: profile.tenantId,
            isLoading: false,
            requiresMfa: false,
            tempToken: null,
          })
        } catch (err) {
          const message = err instanceof Error ? err.message : "Code MFA invalide"
          set({ mfaError: message, isLoading: false })
          throw err
        }
      },

      logout: async () => {
        const { refreshToken } = get()
        if (refreshToken) {
          try {
            await apiLogout(refreshToken)
          } catch {
            // ignore
          }
        }
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
          requiresMfa: false,
          isLoading: false,
          tenantId: null,
          tempToken: null,
          mfaError: null,
          loginError: null,
        })
      },

      refresh: async () => {
        const { refreshToken } = get()
        if (!refreshToken) return
        try {
          const result = await apiRefreshToken(refreshToken)
          set({
            accessToken: result.accessToken,
            refreshToken: result.refreshToken,
          })
        } catch {
          get().logout()
        }
      },

      setTokens: (access, refresh) => {
        set({ accessToken: access, refreshToken: refresh })
      },

      clearErrors: () => {
        set({ loginError: null, mfaError: null })
      },

      setHasHydrated: (value) => {
        set({ isHydrated: value })
      },
    }),
    {
      name: "hiqore-auth",
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        tenantId: state.tenantId,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.isHydrated = true
        }
      },
    }
  )
)
