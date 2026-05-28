import { apiClient } from "./client"
import type {
  LoginInput,
  MfaVerifyInput,
  RefreshInput,
  LogoutInput,
} from "@hiqore/shared-types"

export type LoginResult =
  | { requiresMfa: true; tempToken: string }
  | {
      requiresMfa: false
      accessToken: string
      refreshToken: string
      expiresIn: string
      tokenType: "Bearer"
      user: {
        id: string
        email: string
        role: string
        tenantId: string
      }
    }

export async function login(credentials: LoginInput) {
  return apiClient<LoginResult>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(credentials),
    skipAuth: true,
  })
}

export async function verifyMfa(tempToken: string, code: string) {
  return apiClient<{
    accessToken: string
    refreshToken: string
    expiresIn: string
    tokenType: "Bearer"
  }>("/api/auth/mfa/verify", {
    method: "POST",
    body: JSON.stringify({ tempToken, code } as MfaVerifyInput),
    skipAuth: true,
  })
}

export async function refreshToken(refreshToken: string) {
  return apiClient<{
    accessToken: string
    refreshToken: string
    expiresIn: string
    tokenType: "Bearer"
  }>("/api/auth/refresh", {
    method: "POST",
    body: JSON.stringify({ refreshToken } as RefreshInput),
    skipAuth: true,
  })
}

export async function getMe() {
  return apiClient<{
    id: string
    email: string
    firstName: string
    lastName: string
    role: string
    tenantId: string
    employeeId: string | null
    lastLogin: string | null
    isActive: boolean
  }>("/api/auth/me")
}

export async function logout(refreshToken: string) {
  return apiClient<{ loggedOut: boolean }>("/api/auth/logout", {
    method: "POST",
    body: JSON.stringify({ refreshToken } as LogoutInput),
  })
}
