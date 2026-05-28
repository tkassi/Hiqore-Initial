import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useTranslation } from "react-i18next"
import { useCreateContract } from "@/api/contract.api"
import { useReferenceValues } from "@/api/reference.api"
import { usePermissions } from "@/hooks/usePermissions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Switch } from "@/components/ui/switch"
import { Slider } from "@/components/ui/slider"
import { SelectField } from "@/components/common/SelectField"
import { DatePickerField } from "@/components/common/DatePickerField"
import { CustomFieldsSection } from "@/components/common/CustomFieldsSection"
import { addDaysToDate } from "@/lib/date-utils"

const contractSchema = z
  .object({
    employeeId: z.string().uuid(),
    ctrNumber: z.string().optional(),
    companyId: z.string().optional(),
    establishmentId: z.string().optional(),
    ctrTypeId: z.enum(["CDI", "CDD", "ALTERNANCE", "STAGE"]),
    ctrReasonId: z.string().optional(),
    startDate: z.string().min(1, "Requis"),
    expectedEndDate: z.string().optional(),
    actualEndDate: z.string().optional(),
    seniorityDate: z.string().optional(),
    trialPeriodEnd: z.string().optional(),
    workTimeTypeId: z.enum(["FULL", "PART"]).default("FULL"),
    activityRate: z.number().min(10).max(100).optional(),
    weeklyHours: z.coerce.number().optional(),
    categoryId: z.string().optional(),
    qualificationId: z.string().optional(),
    jobPositionId: z.string().optional(),
    coeff: z.string().optional(),
    stepLevel: z.string().optional(),
    gradeLevel: z.string().optional(),
    baseSalary: z.coerce.number().min(1766.92, "Salaire minimum : 1766.92 €"),
    currencyId: z.string().optional(),
    paymentMethodId: z.string().optional(),
    iban: z.string().optional(),
    bic: z.string().optional(),
    workLocationId: z.string().optional(),
    remoteWorkFlag: z.boolean().optional(),
    remoteWorkDays: z.coerce.number().min(0).max(5).optional(),
    ctrStatus: z.enum(["ACT", "SUS", "TERM", "ARCH"]).default("ACT"),
    ctrJsonExt: z.record(z.unknown()).optional(),
  })
  .refine(
    (data) => {
      if (data.ctrTypeId === "CDD" && !data.expectedEndDate) return false
      return true
    },
    { message: "Date de fin prévue requise pour un CDD", path: ["expectedEndDate"] }
  )
  .refine(
    (data) => {
      if (data.startDate && data.expectedEndDate) {
        return new Date(data.expectedEndDate) > new Date(data.startDate)
      }
      return true
    },
    { message: "La fin prévue doit être après le début", path: ["expectedEndDate"] }
  )

type ContractFormData = z.input<typeof contractSchema>

interface ContractFormModalProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  employeeId: string
}

export function ContractFormModal({
  open,
  onOpenChange,
  employeeId,
}: ContractFormModalProps) {
  const { t } = useTranslation()
  const { isFieldMasked } = usePermissions()
  const createMutation = useCreateContract()
  const { data: refCtrType } = useReferenceValues("REF_CTR_TYPE")
  const { data: refReason } = useReferenceValues("REF_CTR_REASON")
  const { data: refWorkTime } = useReferenceValues("REF_WORK_TIME")
  const { data: refCategory } = useReferenceValues("REF_CATEGORY")
  const { data: refDevise } = useReferenceValues("REF_DEVISE")
  const { data: refPayment } = useReferenceValues("REF_PAYMENT_METHOD")

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ContractFormData>({
    resolver: zodResolver(contractSchema),
    defaultValues: {
      employeeId,
      workTimeTypeId: "FULL",
      ctrStatus: "ACT",
      baseSalary: 1766.92,
      remoteWorkFlag: false,
      ctrJsonExt: {},
    },
  })

  const ctrTypeId = watch("ctrTypeId")
  const workTimeTypeId = watch("workTimeTypeId")
  const remoteWorkFlag = watch("remoteWorkFlag")

  const isCdd = ctrTypeId === "CDD"
  const isPartTime = workTimeTypeId === "PART"

  const toOptions = (refs?: { refCode: string; refLabelKey: string }[]) =>
    refs?.map((r) => ({ value: r.refCode, label: r.refLabelKey })) ?? []

  const onSubmit = (data: ContractFormData) => {
    const payload = {
      ...data,
      activityRate: data.activityRate ? String(data.activityRate) : undefined,
      weeklyHours: data.weeklyHours ? String(data.weeklyHours) : undefined,
      baseSalary: String(data.baseSalary),
      remoteWorkDays: data.remoteWorkDays,
    }
    createMutation.mutate(payload as never, {
      onSuccess: () => {
        reset()
        onOpenChange(false)
      },
    })
  }

  const maxStartDate = addDaysToDate(new Date(), 365)

  const customFieldValues = watch("ctrJsonExt") as Record<string, unknown> | undefined

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {t("contracts.form.title") ?? "Nouveau contrat"}
          </DialogTitle>
          <DialogDescription>
            {t("contracts.form.desc") ?? "Remplissez les informations du contrat"}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit as never)} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>{t("contracts.fields.ctrNumber") ?? "N° contrat"}</Label>
              <Input {...register("ctrNumber")} placeholder="AUTO-001" />
            </div>
            <div className="space-y-2">
              <Label>{t("contracts.fields.ctrType") ?? "Type"} *</Label>
              <SelectField
                value={watch("ctrTypeId")}
                onChange={(v) => setValue("ctrTypeId", v as "CDI" | "CDD" | "ALTERNANCE" | "STAGE")}
                options={toOptions(refCtrType)}
              />
              {errors.ctrTypeId && (
                <p className="text-xs text-danger-500">{errors.ctrTypeId.message}</p>
              )}
            </div>
            {isCdd && (
              <div className="space-y-2">
                <Label>{t("contracts.fields.ctrReason") ?? "Motif CDD"}</Label>
                <SelectField
                  value={watch("ctrReasonId")}
                  onChange={(v) => setValue("ctrReasonId", v)}
                  options={toOptions(refReason)}
                />
              </div>
            )}
            <div className="space-y-2">
              <Label>{t("contracts.fields.startDate") ?? "Date début"} *</Label>
              <DatePickerField
                value={watch("startDate")}
                onChange={(v) => setValue("startDate", v ?? "")}
                maxDate={maxStartDate}
              />
              {errors.startDate && (
                <p className="text-xs text-danger-500">{errors.startDate.message}</p>
              )}
            </div>
            {isCdd && (
              <div className="space-y-2">
                <Label>{t("contracts.fields.expectedEndDate") ?? "Fin prévue"} *</Label>
                <DatePickerField
                  value={watch("expectedEndDate") ?? null}
                  onChange={(v) => setValue("expectedEndDate", v ?? undefined)}
                />
                {errors.expectedEndDate && (
                  <p className="text-xs text-danger-500">{errors.expectedEndDate.message}</p>
                )}
              </div>
            )}
            <div className="space-y-2">
              <Label>{t("contracts.fields.workTimeType") ?? "Régime"} *</Label>
              <SelectField
                value={watch("workTimeTypeId")}
                onChange={(v) => setValue("workTimeTypeId", v as "FULL" | "PART")}
                options={toOptions(refWorkTime)}
              />
            </div>
            {isPartTime && (
              <div className="space-y-2">
                <Label>{t("contracts.fields.activityRate") ?? "Taux d'activité"}</Label>
                <Slider
                  value={[watch("activityRate") ?? 50]}
                  onValueChange={([v]) => setValue("activityRate", v)}
                  min={10}
                  max={100}
                  step={5}
                />
                <div className="text-right text-xs text-muted-foreground">
                  {watch("activityRate") ?? 50}%
                </div>
              </div>
            )}
            <div className="space-y-2">
              <Label>{t("contracts.fields.weeklyHours") ?? "Heures / semaine"}</Label>
              <Input {...register("weeklyHours")} type="number" />
            </div>
            <div className="space-y-2">
              <Label>{t("contracts.fields.category") ?? "Catégorie"}</Label>
              <SelectField
                value={watch("categoryId")}
                onChange={(v) => setValue("categoryId", v)}
                options={toOptions(refCategory)}
              />
            </div>
            {!isFieldMasked("baseSalary") ? (
              <div className="space-y-2">
                <Label>{t("contracts.fields.baseSalary") ?? "Salaire de base"} *</Label>
                <Input {...register("baseSalary")} type="number" step="0.01" />
                {errors.baseSalary && (
                  <p className="text-xs text-danger-500">{errors.baseSalary.message}</p>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <Label>{t("contracts.fields.baseSalary") ?? "Salaire de base"}</Label>
                <Input disabled placeholder="•••••" />
              </div>
            )}
            <div className="space-y-2">
              <Label>{t("contracts.fields.currency") ?? "Devise"}</Label>
              <SelectField
                value={watch("currencyId")}
                onChange={(v) => setValue("currencyId", v)}
                options={toOptions(refDevise)}
              />
            </div>
            <div className="space-y-2">
              <Label>{t("contracts.fields.paymentMethod") ?? "Mode de paiement"}</Label>
              <SelectField
                value={watch("paymentMethodId")}
                onChange={(v) => setValue("paymentMethodId", v)}
                options={toOptions(refPayment)}
              />
            </div>
            {!isFieldMasked("iban") ? (
              <div className="space-y-2">
                <Label>{t("contracts.fields.iban") ?? "IBAN"}</Label>
                <Input {...register("iban")} placeholder="FR76 **** **** **** **** **** ***" />
              </div>
            ) : (
              <div className="space-y-2">
                <Label>{t("contracts.fields.iban") ?? "IBAN"}</Label>
                <Input disabled placeholder="•••• •••• •••• •••• ••••" />
              </div>
            )}
            <div className="space-y-2">
              <Label>{t("contracts.fields.bic") ?? "BIC"}</Label>
              <Input {...register("bic")} />
            </div>
            <div className="flex items-center gap-3 pt-6">
              <Switch
                checked={remoteWorkFlag ?? false}
                onCheckedChange={(v) => setValue("remoteWorkFlag", v)}
              />
              <Label>{t("contracts.fields.remoteWork") ?? "Télétravail"}</Label>
            </div>
            {remoteWorkFlag && (
              <div className="space-y-2">
                <Label>{t("contracts.fields.remoteWorkDays") ?? "Jours TT / semaine"}</Label>
                <Input {...register("remoteWorkDays")} type="number" min={0} max={5} />
              </div>
            )}
          </div>

          <CustomFieldsSection
            entityType="CONTRACT"
            values={customFieldValues ?? {}}
            onChange={(key, value) =>
              setValue("ctrJsonExt", {
                ...customFieldValues,
                [key]: value,
              })
            }
          />

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t("common.cancel") ?? "Annuler"}
            </Button>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending
                ? t("common.saving") ?? "Enregistrement..."
                : t("common.save") ?? "Enregistrer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
