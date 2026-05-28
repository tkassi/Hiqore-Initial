import { useCallback } from "react"
import { SearchInput } from "./SearchInput"
import { SelectField } from "./SelectField"
import type { SelectOption } from "./SelectField"

export type FilterType = "TEXT" | "SELECT" | "MULTISELECT"

export interface FilterConfig {
  key: string
  label: string
  type: FilterType
  options?: SelectOption[]
  isLoading?: boolean
}

interface FilterBarProps {
  filters: FilterConfig[]
  values: Record<string, string | string[] | undefined>
  onChange: (key: string, value: string | string[] | undefined) => void
  searchPlaceholder?: string
  searchValue?: string
  onSearchChange?: (value: string) => void
}

export function FilterBar({
  filters,
  values,
  onChange,
  searchPlaceholder = "Rechercher...",
  searchValue,
  onSearchChange,
}: FilterBarProps) {
  const handleMultiSelectChange = useCallback(
    (key: string, value: string) => {
      const current = values[key]
      const arr = Array.isArray(current)
        ? current
        : current
          ? [current]
          : []
      if (arr.includes(value)) {
        const next = arr.filter((v) => v !== value)
        onChange(key, next.length > 0 ? next : undefined)
      } else {
        onChange(key, [...arr, value])
      }
    },
    [values, onChange]
  )

  return (
    <div className="flex flex-wrap items-end gap-3">
      {onSearchChange && (
        <SearchInput
          value={searchValue}
          onChange={onSearchChange}
          placeholder={searchPlaceholder}
        />
      )}
      {filters.map((filter) => {
        const val = values[filter.key]
        if (filter.type === "TEXT") {
          return null // handled by SearchInput
        }
        if (filter.type === "SELECT") {
          return (
            <div key={filter.key} className="w-48">
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                {filter.label}
              </label>
              <SelectField
                value={typeof val === "string" ? val : undefined}
                onChange={(v) => onChange(filter.key, v)}
                options={filter.options ?? []}
                placeholder={filter.label}
                isLoading={filter.isLoading}
              />
            </div>
          )
        }
        if (filter.type === "MULTISELECT") {
          const selected = Array.isArray(val) ? val : val ? [val] : []
          return (
            <div key={filter.key} className="w-56">
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                {filter.label}
              </label>
              <div className="flex flex-wrap gap-1">
                {(filter.options ?? []).map((opt) => {
                  const isSelected = selected.includes(opt.value)
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        handleMultiSelectChange(filter.key, opt.value)
                      }
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors ${
                        isSelected
                          ? "bg-primary-500 text-white"
                          : "bg-muted text-muted-foreground hover:bg-muted/80"
                      }`}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
            </div>
          )
        }
        return null
      })}
    </div>
  )
}
