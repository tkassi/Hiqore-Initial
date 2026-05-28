import { useAuthStore } from "@/stores/auth.store"

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000"

interface RequestConfig extends RequestInit {
  skipAuth?: boolean
}

class ApiError extends Error {
  status: number
  code?: string
  constructor(message: string, status: number, code?: string) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.code = code
  }
}

let refreshPromise: Promise<void> | null = null

async function refreshAccessToken(): Promise<void> {
  const { refreshToken, setTokens, logout } = useAuthStore.getState()
  if (!refreshToken) {
    logout()
    window.location.href = "/login"
    throw new ApiError("Session expirée", 401)
  }

  try {
    const res = await fetch(`${BASE_URL}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    })

    if (!res.ok) {
      throw new Error("Refresh failed")
    }

    const json = await res.json()
    const data = json.data
    setTokens(data.accessToken, data.refreshToken)
  } catch (error) {
    logout()
    window.location.href = "/login"
    throw new ApiError("Session expirée", 401)
  }
}

async function getValidAccessToken(): Promise<string | null> {
  const { accessToken } = useAuthStore.getState()
  if (!accessToken) return null

  // Validate JWT expiry claim
  try {
    const payload = JSON.parse(atob(accessToken.split(".")[1]))

    // Validate that exp claim exists and is a valid number
    if (!payload.exp || typeof payload.exp !== "number") {
      // Missing or invalid exp claim - token is malformed, treat as expired
      throw new Error("JWT missing or invalid exp claim")
    }

    const exp = payload.exp * 1000
    // Token valid if expiration is more than 30 seconds away
    if (Date.now() < exp - 30000) {
      return accessToken
    }
  } catch {
    // If JWT parsing fails or validation fails, trigger refresh
    // (catch block intentionally silent to proceed with refresh below)
  }

  // Token expired or about to expire, refresh
  // Use a semaphore pattern: only one refresh in flight at a time
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        await refreshAccessToken()
      } finally {
        refreshPromise = null
      }
    })()
  }

  await refreshPromise
  return useAuthStore.getState().accessToken
}

export async function apiClient<T = unknown>(
  endpoint: string,
  config: RequestConfig = {}
): Promise<T> {
  const { skipAuth, ...init } = config
  const url = `${BASE_URL}${endpoint}`

  const headers = new Headers(init.headers)
  headers.set("Content-Type", "application/json")

  if (!skipAuth) {
    const token = await getValidAccessToken()
    if (token) {
      headers.set("Authorization", `Bearer ${token}`)
    }
    const { tenantId } = useAuthStore.getState()
    if (tenantId) {
      headers.set("X-Tenant-Id", tenantId)
    }
  }

  const res = await fetch(url, {
    ...init,
    headers,
  })

  if (res.status === 401 && !skipAuth) {
    // Try silent refresh once using semaphore pattern
    if (!refreshPromise) {
      refreshPromise = (async () => {
        try {
          await refreshAccessToken()
        } finally {
          refreshPromise = null
        }
      })()
    }

    try {
      await refreshPromise
      // Retry original request
      const retryToken = useAuthStore.getState().accessToken
      if (retryToken) {
        headers.set("Authorization", `Bearer ${retryToken}`)
      }
      const retryRes = await fetch(url, {
        ...init,
        headers,
      })
      const retryJson = await retryRes.json()
      if (!retryRes.ok) {
        throw new ApiError(
          retryJson?.error?.message || retryRes.statusText,
          retryRes.status,
          retryJson?.error?.code
        )
      }
      return retryJson.data ?? retryJson
    } catch {
      useAuthStore.getState().logout()
      window.location.href = "/login"
      throw new ApiError("Session expirée", 401)
    }
  }

  const json = await res.json()
  if (!res.ok) {
    throw new ApiError(
      json?.error?.message || res.statusText,
      res.status,
      json?.error?.code
    )
  }

  return json.data ?? json
}

export { ApiError }
