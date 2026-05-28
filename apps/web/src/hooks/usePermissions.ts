import { useAuthStore } from "@/stores/auth.store"

type Role = "ADMIN" | "DRH" | "RH_MANAGER" | "RH_GESTIONNAIRE" | "MANAGER" | "EMPLOYEE"

const ROLE_HIERARCHY: Record<Role, number> = {
  ADMIN: 100,
  DRH: 80,
  RH_MANAGER: 60,
  RH_GESTIONNAIRE: 40,
  MANAGER: 20,
  EMPLOYEE: 10,
}

const WRITE_ROLES: Role[] = ["ADMIN", "DRH", "RH_MANAGER", "RH_GESTIONNAIRE"]
const DELETE_ROLES: Role[] = ["ADMIN", "DRH", "RH_MANAGER"]
const MASKED_FIELD_ROLES: Role[] = ["MANAGER", "RH_GESTIONNAIRE"]

const PAYSIP_READ_ROLES: Role[] = ["ADMIN", "DRH", "RH_MANAGER", "RH_GESTIONNAIRE"]
const PAYSIP_WRITE_ROLES: Role[] = ["ADMIN", "DRH", "RH_MANAGER"]
const PAYSIP_VALIDATE_ROLES: Role[] = ["ADMIN", "DRH", "RH_MANAGER"]
const RULE_EDIT_ROLES: Role[] = ["ADMIN", "DRH", "RH_MANAGER"]
const CONTRIBUTION_VIEW_ROLES: Role[] = ["ADMIN", "DRH", "RH_MANAGER", "RH_GESTIONNAIRE"]

export function usePermissions() {
  const { user } = useAuthStore()
  const role = (user?.role ?? "EMPLOYEE") as Role
  const level = ROLE_HIERARCHY[role] ?? 0
  const admin = role === "ADMIN"

  // FIX: ADMIN a les droits totaux (bypass tous les checks)
  const canRead = (_field?: string) => admin || level >= ROLE_HIERARCHY.EMPLOYEE
  const canWrite = (_field?: string) => admin || WRITE_ROLES.includes(role)
  const canDelete = () => admin || DELETE_ROLES.includes(role)
  const isFieldVisible = (_field?: string) => true
  const isFieldMasked = (field?: string) => {
    if (admin) return false
    if (!field) return false
    const maskedFields = ["iban", "baseSalary"]
    const isMaskedField = maskedFields.some((f) =>
      field.toLowerCase().includes(f.toLowerCase())
    )
    return isMaskedField && MASKED_FIELD_ROLES.includes(role)
  }

  const isAdmin = () => admin
  const isDrh = () => role === "DRH"
  const canSeeSalary = () =>
    admin || ["ADMIN", "DRH", "RH_MANAGER"].includes(role)

  const canAccessPayslip = () => PAYSIP_READ_ROLES.includes(role)
  const canCreatePayslip = () => PAYSIP_WRITE_ROLES.includes(role)
  const canValidatePayslip = () => PAYSIP_VALIDATE_ROLES.includes(role)
  const canEditRules = () => RULE_EDIT_ROLES.includes(role)
  const canViewContributions = () => CONTRIBUTION_VIEW_ROLES.includes(role)
  const isPayslipReadOnly = (status?: string) =>
    status !== "DRAFT" || role === "RH_GESTIONNAIRE"

  return {
    role,
    canRead,
    canWrite,
    canDelete,
    isFieldVisible,
    isFieldMasked,
    isAdmin,
    isDrh,
    canSeeSalary,
    canAccessPayslip,
    canCreatePayslip,
    canValidatePayslip,
    canEditRules,
    canViewContributions,
    isPayslipReadOnly,
  }
}
