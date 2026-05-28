import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useTranslation } from "react-i18next"
import { useCreateSituation } from "@/api/situation.api"
import { useReferenceValues } from "@/api/reference.api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Slider } from "@/components/ui/slider"
import { SelectField } from "@/components/common/SelectField"
import { DatePickerField } from "@/components/common/DatePickerField"
import { CustomFieldsSection } from "@/components/common/CustomFieldsSection"

const situationSchema = z.object({
  effectiveDate: z.string().min(1, "Requis"),
  reasonId: z.string().min(1, "Requis"),
  statusId: z.string().min(1, "Requis"),
  jobPositionId: z.string().optional(),
  departmentId: z.string().optional(),
  serviceId: z.string().optional(),
  teamId: z.string().optional(),
  managerEmployeeId: z.string().optional(),
  workLocationId: z.string().optional(),
  baseSalary: z.coerce.number().optional(),
  workTimeTypeId: z.string().optional(),
  activityRate: z.number().min(10).max(100).optional(),
  weeklyHours: z.coerce.number().optional(),
  scheduleId: z.string().optional(),
  coeff: z.string().optional(),
  stepLevel: z.string().optional(),
  gradeLevel: z.string().optional(),
  comments: z.string().optional(),
  sitJsonExt: z.record(z.unknown()).optional(),
})

type SituationFormData = z.infer<typeof situationSchema>

interface SituationFormProps {
  employeeId?: string
  contractId?: string
  disabled?: boolean
}

export function SituationForm({
  contractId,
  disabled,
}: SituationFormProps) {
  const { t } = useTranslation()
  const createMutation = useCreateSituation()
  const { data: refReason } = useReferenceValues("REF_REASON_SIT")
  const { data: refStatus } = useReferenceValues("REF_STATUS_SIT")
  const { data: refDept } = useReferenceValues("REF_DEPARTMENT")
  const { data: refWorkTime } = useReferenceValues("REF_WORK_TIME")
  const { data: refSchedule } = useReferenceValues("REF_SCHEDULE")

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<SituationFormData>({
    resolver: zodResolver(situationSchema),
    defaultValues: {
      statusId: "ACTIVE",
      sitJsonExt: {},
    },
  })

  const toOptions = (refs?: { refCode: string; refLabelKey: string }[]) =>
    refs?.map((r) => ({ value: r.refCode, label: r.refLabelKey })) ?? []

  const onSubmit = (data: SituationFormData) => {
    if (!contractId) return
    const payload = {
      ...data,
      activityRate: data.activityRate ? String(data.activityRate) : undefined,
      weeklyHours: data.weeklyHours ? String(data.weeklyHours) : undefined,
      baseSalary: data.baseSalary ? String(data.baseSalary) : undefined,
    }
    createMutation.mutate(
      { contractId, data: payload as never },
      {
        onSuccess: () => {
          reset()
        },
      }
    )
  }

  if (!contractId) {
    return (
      <div className="rounded-lg border bg-card p-8 text-center text-muted-foreground">
        {t("situations.noContract") ?? "Aucun contrat actif pour ajouter une situation."}
      </div>
    )
  }

  return (
    <div className="rounded-lg border bg-card p-6">
      <h3 className="text-lg font-semibold mb-4">
        {t("situations.newTitle") ?? "Nouvelle situation"}
      </h3>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-2">
            <Label>{t("situations.fields.effectiveDate") ?? "Date d'effet"} *</Label>
            <DatePickerField
              value={watch("effectiveDate")}
              onChange={(v) => setValue("effectiveDate", v ?? "")}
              disabled={disabled}
            />
            {errors.effectiveDate && (
              <p className="text-xs text-danger-500">{errors.effectiveDate.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label>{t("situations.fields.reason") ?? "Motif"} *</Label>
            <SelectField
              value={watch("reasonId")}
              onChange={(v) => setValue("reasonId", v)}
              options={toOptions(refReason)}
              disabled={disabled}
            />
            {errors.reasonId && (
              <p className="text-xs text-danger-500">{errors.reasonId.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label>{t("situations.fields.status") ?? "Statut"} *</Label>
            <SelectField
              value={watch("statusId")}
              onChange={(v) => setValue("statusId", v)}
              options={toOptions(refStatus)}
              disabled={disabled}
            />
            {errors.statusId && (
              <p className="text-xs text-danger-500">{errors.statusId.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label>{t("situations.fields.department") ?? "Département"}</Label>
            <SelectField
              value={watch("departmentId")}
              onChange={(v) => setValue("departmentId", v)}
              options={toOptions(refDept)}
              disabled={disabled}
            />
          </div>
          <div className="space-y-2">
            <Label>{t("situations.fields.jobPosition") ?? "Poste"}</Label>
            <Input {...register("jobPositionId")} disabled={disabled} />
          </div>
          <div className="space-y-2">
            <Label>{t("situations.fields.manager") ?? "Manager"}</Label>
            <Input {...register("managerEmployeeId")} disabled={disabled} />
          </div>
          <div className="space-y-2">
            <Label>{t("situations.fields.baseSalary") ?? "Salaire de base"}</Label>
            <Input {...register("baseSalary")} type="number" step="0.01" disabled={disabled} />
          </div>
          <div className="space-y-2">
            <Label>{t("situations.fields.workTimeType") ?? "Régime"}</Label>
            <SelectField
              value={watch("workTimeTypeId")}
              onChange={(v) => setValue("workTimeTypeId", v)}
              options={toOptions(refWorkTime)}
              disabled={disabled}
            />
          </div>
          <div className="space-y-2">
            <Label>{t("situations.fields.activityRate") ?? "Taux d'activité"}</Label>
            <Slider
              value={[watch("activityRate") ?? 100]}
              onValueChange={([v]) => setValue("activityRate", v)}
              min={10}
              max={100}
              step={5}
              disabled={disabled}
            />
            <div className="text-right text-xs text-muted-foreground">
              {watch("activityRate") ?? 100}%
            </div>
          </div>
          <div className="space-y-2">
            <Label>{t("situations.fields.weeklyHours") ?? "Heures / semaine"}</Label>
            <Input {...register("weeklyHours")} type="number" disabled={disabled} />
          </div>
          <div className="space-y-2">
            <Label>{t("situations.fields.schedule") ?? "Horaire"}</Label>
            <SelectField
              value={watch("scheduleId")}
              onChange={(v) => setValue("scheduleId", v)}
              options={toOptions(refSchedule)}
              disabled={disabled}
            />
          </div>
          <div className="space-y-2">
            <Label>{t("situations.fields.coeff") ?? "Coefficient"}</Label>
            <Input {...register("coeff")} disabled={disabled} />
          </div>
          <div className="space-y-2">
            <Label>{t("situations.fields.stepLevel") ?? "Échelon"}</Label>
            <Input {...register("stepLevel")} disabled={disabled} />
          </div>
          <div className="space-y-2">
            <Label>{t("situations.fields.gradeLevel") ?? "Niveau"}</Label>
            <Input {...register("gradeLevel")} disabled={disabled} />
          </div>
          <div className="space-y-2 sm:col-span-2 lg:col-span-3">
            <Label>{t("situations.fields.comments") ?? "Commentaires"}</Label>
            <Textarea {...register("comments")} disabled={disabled} rows={3} />
          </div>
        </div>

        <CustomFieldsSection
          entityType="SITUATION"
          values={(watch("sitJsonExt") as Record<string, unknown>) ?? {}}
          onChange={(key, value) =>
            setValue("sitJsonExt", {
              ...(watch("sitJsonExt") as Record<string, unknown>),
              [key]: value,
            })
          }
          disabled={disabled}
        />

        {!disabled && (
          <div className="flex justify-end">
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending
                ? t("common.saving") ?? "Enregistrement..."
                : t("situations.add") ?? "Ajouter une situation"}
            </Button>
          </div>
        )}
      </form>
    </div>
  )
}
