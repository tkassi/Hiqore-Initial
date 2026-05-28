import { useState, useRef } from "react"
import { Textarea } from "@/components/ui/textarea"
import { useTranslation } from "react-i18next"

const SUGGESTED_VARIABLES = [
  "baseSalary",
  "activityRate",
  "seniorityYears",
  "grossSalary",
  "taxableNet",
  "netPay",
  "hoursWorked",
  "overtimeHours",
  "ssCeiling",
  "contractType",
]

interface FormulaEditorProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
}

export function FormulaEditor({ value, onChange, placeholder }: FormulaEditorProps) {
  const { t } = useTranslation("paie")
  const [showSuggestions, setShowSuggestions] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  return (
    <div className="relative">
      <Textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? t("rule_formula")}
        className="min-h-[80px] font-mono text-sm"
        onFocus={() => setShowSuggestions(true)}
        onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
      />
      {showSuggestions && (
        <div className="absolute z-10 mt-1 w-full rounded-md border bg-popover p-2 shadow-md">
          <p className="mb-1 text-xs text-muted-foreground">Variables disponibles :</p>
          <div className="flex flex-wrap gap-1">
            {SUGGESTED_VARIABLES.map((v) => (
              <button
                key={v}
                type="button"
                className="rounded bg-muted px-1.5 py-0.5 text-xs font-mono hover:bg-accent"
                onClick={() => {
                  onChange(value ? `${value} ${v}` : v)
                  textareaRef.current?.focus()
                }}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
