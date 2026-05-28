import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen, fireEvent, waitFor } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import LoginPage from "./LoginPage"

// Mock react-i18next
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: "fr" } }),
}))

// Mock auth store
const { mockLogin, mockVerifyMfa, mockClearErrors } = vi.hoisted(() => ({
  mockLogin: vi.fn(),
  mockVerifyMfa: vi.fn(),
  mockClearErrors: vi.fn(),
}))

vi.mock("@/stores/auth.store", () => {
  const useAuthStore = Object.assign(
    () => ({
      login: mockLogin,
      verifyMfa: mockVerifyMfa,
      requiresMfa: false,
      isLoading: false,
      isAuthenticated: false,
      tempToken: null,
      loginError: null,
      mfaError: null,
      clearErrors: mockClearErrors,
    }),
    {
      getState: () => ({ requiresMfa: false }),
    }
  )
  return { useAuthStore }
})

describe("LoginPage", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("renders login form with email and password", () => {
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    )
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /login/i })).toBeInTheDocument()
  })

  it("calls login on submit", async () => {
    mockLogin.mockResolvedValueOnce(undefined)
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    )
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: "test@example.com" },
    })
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: "password123" },
    })
    fireEvent.click(screen.getByRole("button", { name: /login/i }))

    await waitFor(() =>
      expect(mockLogin).toHaveBeenCalledWith("test@example.com", "password123", undefined)
    )
  })
})
