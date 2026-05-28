import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"

export interface SelectOption {
  value: string
  label: string
}

interface SelectFieldProps {
  value?: string | null
  onChange: (value: string) => void
  options: SelectOption[]
  placeholder?: string
  disabled?: boolean
  isLoading?: boolean
}

export function SelectField({
  value,
  onChange,
  options,
  placeholder,
  disabled,
  isLoading,
}: SelectFieldProps) {
  if (isLoading) {
    return <Skeleton className="h-10 w-full" />
  }

  return (
    <Select
      value={value ?? undefined}
      onValueChange={onChange}
      disabled={disabled || options.length === 0}
    >
      <SelectTrigger>
        <SelectValue placeholder={placeholder ?? "Sélectionner..."} />
      </SelectTrigger>
      <SelectContent>
        {options.map((opt) => (
          <SelectItem key={opt.value} value={opt.value}>
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
