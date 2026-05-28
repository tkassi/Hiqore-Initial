import { Badge } from "@/components/ui/badge"
import type { VariantProps } from "class-variance-authority"
import { badgeVariants } from "@/components/ui/badge"

type BadgeVariant = NonNullable<VariantProps<typeof badgeVariants>["variant"]>

const CTR_TYPE_MAP: Record<string, BadgeVariant> = {
  CDI: "success",
  CDD: "warning",
  ALTERNANCE: "secondary",
  STAGE: "default",
}

const STATUS_MAP: Record<string, BadgeVariant> = {
  ACTIVE: "success",
  SUSPENDED: "warning",
  LEFT: "destructive",
}

const CTR_STATUS_MAP: Record<string, BadgeVariant> = {
  ACT: "success",
  SUS: "warning",
  TERM: "destructive",
  ARCH: "muted",
}

const SIT_REASON_MAP: Record<string, BadgeVariant> = {
  PROMO: "secondary",
  MUT: "warning",
  AUG: "success",
  EMB: "default",
}

const SIT_STATUS_MAP: Record<string, BadgeVariant> = {
  ACTIVE: "success",
  LEAVE: "secondary",
  SICK: "warning",
  MATERNITY: "default",
  SUSPENDED: "destructive",
}

interface BadgeFieldProps {
  value: string | null | undefined
  mapName?: "CTR_TYPE" | "STATUS" | "CTR_STATUS" | "SIT_REASON" | "SIT_STATUS"
  colorMap?: Record<string, string>
  labelMap?: Record<string, string>
  fallback?: string
}

const MAPS: Record<string, Record<string, BadgeVariant>> = {
  CTR_TYPE: CTR_TYPE_MAP,
  STATUS: STATUS_MAP,
  CTR_STATUS: CTR_STATUS_MAP,
  SIT_REASON: SIT_REASON_MAP,
  SIT_STATUS: SIT_STATUS_MAP,
}

export function BadgeField({
  value,
  mapName,
  colorMap,
  labelMap,
  fallback = "-",
}: BadgeFieldProps) {
  if (!value) {
    return <span className="text-muted-foreground text-xs">{fallback}</span>
  }

  const variant = mapName
    ? (MAPS[mapName]?.[value] ?? "default")
    : "default"

  const label = labelMap?.[value] ?? value

  if (colorMap && colorMap[value]) {
    return (
      <span
        className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold"
        style={{ backgroundColor: colorMap[value], color: "#fff" }}
      >
        {label}
      </span>
    )
  }

  return <Badge variant={variant}>{label}</Badge>
}
