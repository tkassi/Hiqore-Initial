import { Badge } from "@/components/ui/badge"
import type { VariantProps } from "class-variance-authority"
import { badgeVariants } from "@/components/ui/badge"

type BadgeVariant = NonNullable<VariantProps<typeof badgeVariants>["variant"]>

const STATUS_MAP: Record<string, BadgeVariant> = {
  DRAFT: "default",
  VALIDATED: "secondary",
  SENT: "warning",
  PAID: "success",
}

const LABEL_MAP: Record<string, string> = {
  DRAFT: "Brouillon",
  VALIDATED: "Validé",
  SENT: "Envoyé",
  PAID: "Payé",
}

interface PayslipStatusBadgeProps {
  status: string
}

export function PayslipStatusBadge({ status }: PayslipStatusBadgeProps) {
  const variant = STATUS_MAP[status] ?? "default"
  const label = LABEL_MAP[status] ?? status

  return <Badge variant={variant}>{label}</Badge>
}
