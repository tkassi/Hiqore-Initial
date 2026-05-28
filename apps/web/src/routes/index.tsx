import { Suspense, lazy, type ReactNode } from "react"
import { Routes, Route, Navigate } from "react-router-dom"
import { AppLayout } from "@/components/layout/AppLayout"
import AuthGuard from "@/routes/guards/AuthGuard"
import { ErrorBoundary } from "@/components/common/ErrorBoundary"
import { LoadingSpinner } from "@/components/common/LoadingSpinner"

const LoginPage = lazy(() => import("@/pages/LoginPage"))
const DashboardPage = lazy(() => import("@/pages/DashboardPage"))
const EmployeeListPage = lazy(() => import("@/pages/EmployeeListPage"))
const EmployeeFormPage = lazy(() => import("@/pages/EmployeeFormPage"))
const NotFoundPage = lazy(() => import("@/pages/NotFoundPage"))
const ForbiddenPage = lazy(() => import("@/pages/ForbiddenPage"))
const SettingsPage = lazy(() => import("@/pages/SettingsPage"))
const PayslipListPage = lazy(() => import("@/pages/PayslipListPage"))
const PayslipDetailPage = lazy(() => import("@/pages/PayslipDetailPage"))
const PayslipSimulationPage = lazy(() => import("@/pages/PayslipSimulationPage"))
const RuleEditorPage = lazy(() => import("@/pages/RuleEditorPage"))
const ContributionsPage = lazy(() => import("@/pages/ContributionsPage"))

function Lazy(p: { children: ReactNode }) {
  return (
    <Suspense fallback={<LoadingSpinner fullPage size="lg" />}>
      {p.children}
    </Suspense>
  )
}

export function AppRoutes() {
  return (
    <ErrorBoundary>
      <Routes>
        <Route
          path="/login"
          element={
            <Lazy>
              <LoginPage />
            </Lazy>
          }
        />
        <Route element={<AuthGuard />}>
          <Route element={<AppLayout />}>
            <Route
              path="/dashboard"
              element={
                <Lazy>
                  <DashboardPage />
                </Lazy>
              }
            />
            <Route
              path="/rh/salaries"
              element={
                <Lazy>
                  <EmployeeListPage />
                </Lazy>
              }
            />
            <Route
              path="/rh/salaries/new"
              element={
                <Lazy>
                  <EmployeeFormPage />
                </Lazy>
              }
            />
            <Route
              path="/rh/salaries/:id"
              element={
                <Lazy>
                  <EmployeeFormPage />
                </Lazy>
              }
            />
            <Route
              path="/settings"
              element={
                <Lazy>
                  <SettingsPage />
                </Lazy>
              }
            />
            <Route
              path="/paie/bullets"
              element={
                <Lazy>
                  <PayslipListPage />
                </Lazy>
              }
            />
            <Route
              path="/paie/bullets/:id"
              element={
                <Lazy>
                  <PayslipDetailPage />
                </Lazy>
              }
            />
            <Route
              path="/paie/simulation"
              element={
                <Lazy>
                  <PayslipSimulationPage />
                </Lazy>
              }
            />
            <Route
              path="/paie/regles"
              element={
                <Lazy>
                  <RuleEditorPage />
                </Lazy>
              }
            />
            <Route
              path="/paie/cotisations"
              element={
                <Lazy>
                  <ContributionsPage />
                </Lazy>
              }
            />
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
          </Route>
        </Route>
        <Route
          path="/forbidden"
          element={
            <Lazy>
              <ForbiddenPage />
            </Lazy>
          }
        />
        <Route
          path="*"
          element={
            <Lazy>
              <NotFoundPage />
            </Lazy>
          }
        />
      </Routes>
    </ErrorBoundary>
  )
}
