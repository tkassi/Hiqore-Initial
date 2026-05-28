import { useState, useMemo } from "react"
import { useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { ArrowLeft, Plus, Save, RotateCcw, Copy } from "lucide-react"
import { useRules, useUpdateRules } from "@/api/payslip.api"
import { useReferenceValues } from "@/api/reference.api"
import { usePermissions } from "@/hooks/usePermissions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent } from "@/components/ui/card"
import { SelectField } from "@/components/common/SelectField"
import { RuleBlock } from "@/components/payslip/RuleBlock"
import { FormulaEditor } from "@/components/payslip/FormulaEditor"
import type { PayslipRule } from "@/api/payslip.api"

const RULE_TYPES = [
  { value: "BASE", label: "Base" },
  { value: "GAIN", label: "Gain" },
  { value: "DEDUCTION", label: "Déduction" },
  { value: "CONTRIBUTION_SAL", label: "Cotisation salariale" },
  { value: "CONTRIBUTION_PAT", label: "Cotisation patronale" },
  { value: "TAX", label: "Taxe" },
  { value: "NET", label: "Net" },
]

export default function RuleEditorPage() {
  const { t } = useTranslation("paie")
  const navigate = useNavigate()
  const { canEditRules } = usePermissions()

  const [countryCode, setCountryCode] = useState("FR")
  const [editingRule, setEditingRule] = useState<PayslipRule | null>(null)

  const { data: rulesData } = useRules(countryCode)
  const { data: countries } = useReferenceValues("REF_PAYS")
  const updateRulesMutation = useUpdateRules()

  const countryOptions = useMemo(() => {
    return (
      countries?.map((c) => ({
        value: c.refCode,
        label: c.refLabelKey,
      })) ?? [{ value: "FR", label: "France" }]
    )
  }, [countries])

  const [rules, setRules] = useState<PayslipRule[]>([])

  // Sync rules from query
  const syncedRules = useMemo(() => {
    if (rulesData) return rulesData
    return rules
  }, [rulesData, rules])

  const handleAddRule = () => {
    const newRule: PayslipRule = {
      countryCode,
      name: "Nouvelle règle",
      nameKey: "rule.new",
      type: "GAIN",
      condition: null,
      formula: "",
      baseRef: null,
      rate: null,
      ceiling: null,
      floor: null,
      isEmployer: false,
      priority: syncedRules.length,
      active: true,
    }
    setRules([...syncedRules, newRule])
    setEditingRule(newRule)
  }

  const handleSave = () => {
    updateRulesMutation.mutate({ countryCode, rules: syncedRules })
  }

  const handleToggleRule = (index: number, active: boolean) => {
    const updated = [...syncedRules]
    updated[index] = { ...updated[index], active }
    setRules(updated)
  }

  if (!canEditRules()) {
    return (
      <div className="flex h-[60vh] items-center justify-center text-muted-foreground">
        Accès interdit
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => navigate("/paie/bullets")}>
              <ArrowLeft className="h-4 w-4 mr-1" />
              {t("bulletins")}
            </Button>
            <span className="text-muted-foreground">|</span>
            <h1 className="text-lg font-bold">{t("rule_editor_title")}</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => setRules([])}>
              <RotateCcw className="mr-2 h-4 w-4" />
              {t("reset_rules")}
            </Button>
            <Button variant="outline">
              <Copy className="mr-2 h-4 w-4" />
              {t("duplicate_rules")}
            </Button>
            <Button onClick={handleSave} disabled={updateRulesMutation.isPending}>
              <Save className="mr-2 h-4 w-4" />
              {t("save_rules")}
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="mb-6 flex items-center gap-4">
          <div className="w-64">
            <Label>{t("select_country")}</Label>
            <SelectField
              value={countryCode}
              onChange={setCountryCode}
              options={countryOptions}
            />
          </div>
        </div>

        <div className="mb-4 flex justify-end">
          <Button onClick={handleAddRule}>
            <Plus className="mr-2 h-4 w-4" />
            Ajouter une règle
          </Button>
        </div>

        <div className="space-y-4">
          {syncedRules
            .sort((a, b) => a.priority - b.priority)
            .map((rule, idx) => (
              <RuleBlock
                key={`${rule.name}-${idx}`}
                rule={rule}
                onToggle={(active) => handleToggleRule(idx, active)}
              />
            ))}
        </div>

        {syncedRules.length === 0 && (
          <div className="rounded-md border bg-card p-8 text-center text-muted-foreground">
            Aucune règle configurée pour ce pays.
          </div>
        )}

        {editingRule && (
          <Card className="mt-6">
            <CardContent className="space-y-4 pt-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>{t("rule_name")}</Label>
                  <Input
                    value={editingRule.name}
                    onChange={(e) =>
                      setEditingRule({ ...editingRule, name: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>{t("rule_type")}</Label>
                  <SelectField
                    value={editingRule.type}
                    onChange={(v) =>
                      setEditingRule({ ...editingRule, type: v as PayslipRule["type"] })
                    }
                    options={RULE_TYPES}
                  />
                </div>
                <div className="space-y-2">
                  <Label>{t("rule_priority")}</Label>
                  <Input
                    type="number"
                    value={editingRule.priority}
                    onChange={(e) =>
                      setEditingRule({
                        ...editingRule,
                        priority: Number(e.target.value),
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>{t("rule_rate")}</Label>
                  <Input
                    type="number"
                    step="0.0001"
                    value={editingRule.rate ?? ""}
                    onChange={(e) =>
                      setEditingRule({
                        ...editingRule,
                        rate: e.target.value || null,
                      })
                    }
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>{t("rule_condition")}</Label>
                <FormulaEditor
                  value={editingRule.condition ?? ""}
                  onChange={(v) =>
                    setEditingRule({ ...editingRule, condition: v || null })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>{t("rule_formula")}</Label>
                <FormulaEditor
                  value={editingRule.formula}
                  onChange={(v) =>
                    setEditingRule({ ...editingRule, formula: v })
                  }
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setEditingRule(null)}>
                  Fermer
                </Button>
                <Button
                  onClick={() => {
                    const updated = [...syncedRules]
                    const idx = updated.findIndex(
                      (r) => r.name === editingRule.name && r.priority === editingRule.priority
                    )
                    if (idx >= 0) updated[idx] = editingRule
                    else updated.push(editingRule)
                    setRules(updated)
                    setEditingRule(null)
                  }}
                >
                  Appliquer
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  )
}
