import { useMemo } from "react"
import { useTenantFields } from "@/api/meta.api"
import { useReferenceValues } from "@/api/reference.api"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { DatePickerField } from "@/components/common/DatePickerField"
import { SelectField } from "@/components/common/SelectField"
import { Skeleton } from "@/components/ui/skeleton"
import { Puzzle } from "lucide-react"

interface CustomFieldsSectionProps {
  entityType: "CONTRACT" | "SITUATION"
  values: Record<string, unknown>
  onChange: (key: string, value: unknown) => void
  disabled?: boolean
}

export function CustomFieldsSection({
  entityType,
  values,
  onChange,
  disabled,
}: CustomFieldsSectionProps) {
  const { data: fields, isLoading } = useTenantFields(entityType)

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-4 w-48" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </div>
    )
  }

  if (!fields || fields.length === 0) {
    return null
  }

  return (
    <div className="rounded-lg border bg-muted/30 p-4 space-y-4">
      <h4 className="font-medium flex items-center gap-2">
        <Puzzle className="h-4 w-4 text-muted-foreground" />
        Champs personnalisés
      </h4>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {fields.map((field) => (
          <CustomFieldInput
            key={field.fieldId}
            field={field}
            value={values[field.fieldName]}
            onChange={(v) => onChange(field.fieldName, v)}
            disabled={disabled}
          />
        ))}
      </div>
    </div>
  )
}

function CustomFieldInput({
  field,
  value,
  onChange,
  disabled,
}: {
  field: {
    fieldName: string
    fieldType: string
    validationRules: Record<string, unknown>
    refTableId: string | null
  }
  value: unknown
  onChange: (v: unknown) => void
  disabled?: boolean
}) {
  const label = (field.validationRules?.label as string) ?? field.fieldName
  const { data: refOptions } = useReferenceValues(field.refTableId ?? "")

  const selectOptions = useMemo(() => {
    if (!refOptions) return []
    return refOptions.map((r) => ({ value: r.refCode, label: r.refLabelKey }))
  }, [refOptions])

  switch (field.fieldType) {
    case "TEXT":
      return (
        <div className="space-y-2">
          <Label className="flex items-center gap-1">
            <Puzzle className="h-3 w-3 text-muted-foreground" />
            {label}
          </Label>
          <Input
            value={(value as string) ?? ""}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
          />
        </div>
      )
    case "NUMBER":
      return (
        <div className="space-y-2">
          <Label className="flex items-center gap-1">
            <Puzzle className="h-3 w-3 text-muted-foreground" />
            {label}
          </Label>
          <Input
            type="number"
            value={(value as number) ?? ""}
            onChange={(e) => onChange(Number(e.target.value))}
            disabled={disabled}
          />
        </div>
      )
    case "BOOLEAN":
      return (
        <div className="flex items-center gap-3 pt-6">
          <Switch
            checked={!!value}
            onCheckedChange={onChange}
            disabled={disabled}
          />
          <Label className="flex items-center gap-1">
            <Puzzle className="h-3 w-3 text-muted-foreground" />
            {label}
          </Label>
        </div>
      )
    case "DATE":
      return (
        <div className="space-y-2">
          <Label className="flex items-center gap-1">
            <Puzzle className="h-3 w-3 text-muted-foreground" />
            {label}
          </Label>
          <DatePickerField
            value={(value as string) ?? null}
            onChange={onChange}
            disabled={disabled}
          />
        </div>
      )
    case "SELECT":
      return (
        <div className="space-y-2">
          <Label className="flex items-center gap-1">
            <Puzzle className="h-3 w-3 text-muted-foreground" />
            {label}
          </Label>
          <SelectField
            value={(value as string) ?? null}
            onChange={(v) => onChange(v)}
            options={selectOptions}
            disabled={disabled}
          />
        </div>
      )
    default:
      return (
        <div className="space-y-2">
          <Label className="flex items-center gap-1">
            <Puzzle className="h-3 w-3 text-muted-foreground" />
            {label}
          </Label>
          <Input
            value={(value as string) ?? ""}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
          />
        </div>
      )
  }
}
