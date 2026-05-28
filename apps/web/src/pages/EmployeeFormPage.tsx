import { useEffect, useMemo, useState } from "react"
import { useParams, useSearchParams, useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useEmployee, useUpdateEmployee, useCreateEmployee } from "@/api/employee.api"
import { useContracts } from "@/api/contract.api"
import { useReferenceValues } from "@/api/reference.api"
import { usePermissions } from "@/hooks/usePermissions"
import { useUnsavedChanges } from "@/hooks/useUnsavedChanges"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"

import { Switch } from "@/components/ui/switch"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Separator } from "@/components/ui/separator"
import { BadgeField } from "@/components/common/BadgeField"
import { SelectField } from "@/components/common/SelectField"
import { DatePickerField } from "@/components/common/DatePickerField"
import { ContractFormModal } from "@/components/contract/ContractFormModal"
import { SituationForm } from "@/components/situation/SituationForm"
import { SituationTimeline } from "@/components/situation/SituationTimeline"
import { EmployeePayslipHistory } from "@/components/payslip/EmployeePayslipHistory"
import { formatDateFR } from "@/lib/date-utils"
import type { Contract } from "@/api/contract.api"
import { ChevronDown, ChevronUp, Save, ArrowLeft, Plus } from "lucide-react"
import { DarkModeToggle } from "@/components/common/DarkModeToggle"
import { WorkflowStepper } from "@/components/workflow/WorkflowStepper"
import { WorkflowActions } from "@/components/workflow/WorkflowActions"
import { WorkflowHistory } from "@/components/workflow/WorkflowHistory"
import { useWorkflowForContract } from "@/api/workflow.api"

const employeeFormSchema = z.object({
  birthLastName: z.string().min(1, "Requis"),
  usageLastName: z.string().min(1, "Requis"),
  firstName: z.string().min(1, "Requis"),
  commonFirstName: z.string().optional(),
  title: z.string().optional(),
  gender: z.enum(["M", "F"]).optional(),
  birthDate: z.string().optional(),
  birthPlace: z.string().optional(),
  birthDeptCode: z.string().optional(),
  birthCountryId: z.string().optional(),
  nationalityId: z.string().optional(),
  nationality2Id: z.string().optional(),
  maritalStatus: z.string().optional(),
  nbChildren: z.coerce.number().min(0).optional(),
  addrStreet: z.string().optional(),
  addrComplement: z.string().optional(),
  addrZipCode: z.string().optional(),
  addrCity: z.string().optional(),
  addrCountryId: z.string().optional(),
  phoneWork: z.string().optional(),
  phonePersonal: z.string().optional(),
  emailWork: z.string().email("Email invalide").optional(),
  emailPersonal: z.string().email("Email invalide").optional(),
  photoUrl: z.string().optional(),
  disabilityFlag: z.boolean().optional(),
  disabilityDate: z.string().optional(),
  preferredLangId: z.string().optional(),
  status: z.enum(["ACTIVE", "SUSPENDED", "LEFT"]).optional(),
})

type EmployeeFormData = z.infer<typeof employeeFormSchema>

export default function EmployeeFormPage() {
  const { t } = useTranslation()
  const { id } = useParams<{ id: string }>()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { canWrite } = usePermissions()

  const mode: "create" | "view" | "edit" = useMemo(() => {
    if (!id || id === "new") return "create"
    if (searchParams.get("mode") === "edit") return "edit"
    return "view"
  }, [id, searchParams])

  const isEditable = mode === "create" || (mode === "edit" && canWrite())

  const { data: employee, isLoading } = useEmployee(
    mode !== "create" ? id : undefined
  )
  const { data: contracts } = useContracts(
    mode !== "create" ? id : undefined
  )

  const { data: refTitles } = useReferenceValues("REF_TITRE")
  const { data: refPays } = useReferenceValues("REF_PAYS")
  const { data: refNationalite } = useReferenceValues("REF_NATIONALITE")
  const { data: refSitFam } = useReferenceValues("REF_SIT_FAM")
  const { data: refLangue } = useReferenceValues("REF_LANGUE")
  const { data: refStatutSal } = useReferenceValues("REF_STATUT_SAL")

  const [openSections, setOpenSections] = useState({
    civil: true,
    coord: true,
    perso: true,
  })

  const [showContractModal, setShowContractModal] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<EmployeeFormData>({
    resolver: zodResolver(employeeFormSchema),
    defaultValues: {
      status: "ACTIVE",
      nbChildren: 0,
      disabilityFlag: false,
    },
  })

  useUnsavedChanges(isDirty, isSubmitting)

  useEffect(() => {
    if (employee) {
      reset({
        birthLastName: employee.birthLastName ?? "",
        usageLastName: employee.usageLastName,
        firstName: employee.firstName,
        commonFirstName: employee.commonFirstName ?? "",
        title: employee.gender === "M" ? "M" : employee.gender === "F" ? "MME" : undefined,
        gender: employee.gender as "M" | "F" | undefined,
        birthDate: employee.birthDate ?? undefined,
        birthPlace: employee.birthPlace ?? "",
        birthDeptCode: employee.birthDeptCode ?? "",
        birthCountryId: employee.birthCountryId ?? "",
        nationalityId: employee.nationalityId ?? "",
        nationality2Id: employee.nationality2Id ?? "",
        maritalStatus: employee.maritalStatus ?? "",
        nbChildren: employee.nbChildren ?? 0,
        addrStreet: employee.addrStreet ?? "",
        addrComplement: employee.addrComplement ?? "",
        addrZipCode: employee.addrZipCode ?? "",
        addrCity: employee.addrCity ?? "",
        addrCountryId: employee.addrCountryId ?? "",
        phoneWork: employee.phoneWork ?? "",
        phonePersonal: employee.phonePersonal ?? "",
        emailWork: employee.emailWork ?? "",
        emailPersonal: employee.emailPersonal ?? "",
        photoUrl: employee.photoUrl ?? "",
        disabilityFlag: employee.disabilityFlag ?? false,
        disabilityDate: employee.disabilityDate ?? "",
        preferredLangId: employee.preferredLangId ?? "fr",
        status: employee.status,
      })
    }
  }, [employee, reset])

  const createMutation = useCreateEmployee()
  const updateMutation = useUpdateEmployee()

  const onSubmit = (data: EmployeeFormData) => {
    if (mode === "create") {
      createMutation.mutate(data as never, {
        onSuccess: (newEmp) => {
          navigate(`/rh/salaries/${newEmp.employeeId}`)
        },
      })
    } else if (id) {
      updateMutation.mutate(
        { id, data: data as never },
        {
          onSuccess: () => {
            navigate(`/rh/salaries/${id}`)
          },
        }
      )
    }
  }

  const disabilityFlag = watch("disabilityFlag")
  const status = watch("status")

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-primary-500 border-t-transparent rounded-full" />
      </div>
    )
  }

  const toOptions = (refs?: { refCode: string; refLabelKey: string }[]) =>
    refs?.map((r) => ({ value: r.refCode, label: r.refLabelKey })) ?? []

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/rh/salaries")}
            >
              <ArrowLeft className="h-4 w-4 mr-1" />
              {t("common.back") ?? "Retour"}
            </Button>
            <span className="text-muted-foreground">|</span>
            <h1 className="text-lg font-bold">
              {mode === "create"
                ? t("employees.newTitle") ?? "Nouveau salarié"
                : `${employee?.firstName} ${employee?.birthLastName}`}
            </h1>
            {status && (
              <BadgeField
                value={status}
                mapName="STATUS"
                labelMap={{
                  ACTIVE: "Actif",
                  SUSPENDED: "Suspendu",
                  LEFT: "Parti",
                }}
              />
            )}
          </div>
          <div className="flex items-center gap-2">
            <DarkModeToggle />
            {isEditable && (
              <Button onClick={handleSubmit(onSubmit)} disabled={isSubmitting}>
                <Save className="mr-2 h-4 w-4" />
                {t("common.save") ?? "Enregistrer"}
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <Tabs defaultValue="identity" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="identity">
              {t("employees.tabs.identity") ?? "Identité"}
            </TabsTrigger>
            <TabsTrigger value="contracts">
              {t("employees.tabs.contracts") ?? "Contrats"}
            </TabsTrigger>
            <TabsTrigger value="situation">
              {t("employees.tabs.situation") ?? "Situation administrative"}
            </TabsTrigger>
            <TabsTrigger value="paie">
              {t("paie:historique_paie") ?? "Historique de paie"}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="identity" className="space-y-6">
            {/* Informations civiles */}
            <Collapsible
              open={openSections.civil}
              onOpenChange={(v) =>
                setOpenSections((s) => ({ ...s, civil: v }))
              }
            >
              <CollapsibleTrigger className="flex w-full items-center justify-between rounded-lg border bg-card p-4 text-left hover:bg-accent/50">
                <span className="font-semibold">
                  {t("employees.sections.civil") ?? "Informations civiles"}
                </span>
                {openSections.civil ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </CollapsibleTrigger>
              <CollapsibleContent className="p-4 pt-2">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="space-y-2">
                    <Label>
                      {t("employees.fields.birthLastName") ?? "Nom de naissance"} *
                    </Label>
                    <Input {...register("birthLastName")} disabled={!isEditable} />
                    {errors.birthLastName && (
                      <p className="text-xs text-danger-500">{errors.birthLastName.message}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label>{t("employees.fields.usageLastName") ?? "Nom d'usage"}</Label>
                    <Input {...register("usageLastName")} disabled={!isEditable} />
                  </div>
                  <div className="space-y-2">
                    <Label>
                      {t("employees.fields.firstName") ?? "Prénom"} *
                    </Label>
                    <Input {...register("firstName")} disabled={!isEditable} />
                    {errors.firstName && (
                      <p className="text-xs text-danger-500">{errors.firstName.message}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label>{t("employees.fields.commonFirstName") ?? "Prénom usuel"}</Label>
                    <Input {...register("commonFirstName")} disabled={!isEditable} />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("employees.fields.title") ?? "Titre"}</Label>
                    <SelectField
                      value={watch("title")}
                      onChange={(v) =>
                        register("title").onChange({ target: { value: v } } as never)
                      }
                      options={toOptions(refTitles)}
                      disabled={!isEditable}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("employees.fields.gender") ?? "Genre"} *</Label>
                    <RadioGroup
                      value={watch("gender")}
                      onValueChange={(v) =>
                        register("gender").onChange({ target: { value: v } } as never)
                      }
                      disabled={!isEditable}
                      className="flex gap-4"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="M" id="gender-m" />
                        <Label htmlFor="gender-m">M</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="F" id="gender-f" />
                        <Label htmlFor="gender-f">F</Label>
                      </div>
                    </RadioGroup>
                  </div>
                  <div className="space-y-2">
                    <Label>{t("employees.fields.birthDate") ?? "Date de naissance"} *</Label>
                    <DatePickerField
                      value={watch("birthDate")}
                      onChange={(v) =>
                        register("birthDate").onChange({ target: { value: v } } as never)
                      }
                      disabled={!isEditable}
                      maxDate={new Date()}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("employees.fields.birthPlace") ?? "Lieu de naissance"}</Label>
                    <Input {...register("birthPlace")} disabled={!isEditable} />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("employees.fields.birthDeptCode") ?? "Dépt. naissance"}</Label>
                    <Input {...register("birthDeptCode")} disabled={!isEditable} />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("employees.fields.birthCountry") ?? "Pays de naissance"}</Label>
                    <SelectField
                      value={watch("birthCountryId")}
                      onChange={(v) =>
                        register("birthCountryId").onChange({ target: { value: v } } as never)
                      }
                      options={toOptions(refPays)}
                      disabled={!isEditable}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("employees.fields.nationality") ?? "Nationalité"}</Label>
                    <SelectField
                      value={watch("nationalityId")}
                      onChange={(v) =>
                        register("nationalityId").onChange({ target: { value: v } } as never)
                      }
                      options={toOptions(refNationalite)}
                      disabled={!isEditable}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("employees.fields.nationality2") ?? "2e nationalité"}</Label>
                    <SelectField
                      value={watch("nationality2Id")}
                      onChange={(v) =>
                        register("nationality2Id").onChange({ target: { value: v } } as never)
                      }
                      options={toOptions(refNationalite)}
                      disabled={!isEditable}
                    />
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>

            {/* Coordonnées */}
            <Collapsible
              open={openSections.coord}
              onOpenChange={(v) =>
                setOpenSections((s) => ({ ...s, coord: v }))
              }
            >
              <CollapsibleTrigger className="flex w-full items-center justify-between rounded-lg border bg-card p-4 text-left hover:bg-accent/50">
                <span className="font-semibold">
                  {t("employees.fields.contact") ?? "Coordonnées"}
                </span>
                {openSections.coord ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </CollapsibleTrigger>
              <CollapsibleContent className="p-4 pt-2">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="space-y-2">
                    <Label>{t("employees.fields.addrStreet") ?? "Rue"}</Label>
                    <Input {...register("addrStreet")} disabled={!isEditable} />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("employees.fields.addrComplement") ?? "Complément"}</Label>
                    <Input {...register("addrComplement")} disabled={!isEditable} />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("employees.fields.addrZipCode") ?? "Code postal"}</Label>
                    <Input {...register("addrZipCode")} disabled={!isEditable} />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("employees.fields.addrCity") ?? "Ville"}</Label>
                    <Input {...register("addrCity")} disabled={!isEditable} />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("employees.fields.addrCountry") ?? "Pays"}</Label>
                    <SelectField
                      value={watch("addrCountryId")}
                      onChange={(v) =>
                        register("addrCountryId").onChange({ target: { value: v } } as never)
                      }
                      options={toOptions(refPays)}
                      disabled={!isEditable}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("employees.fields.phoneWork") ?? "Tél. pro"}</Label>
                    <Input {...register("phoneWork")} disabled={!isEditable} />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("employees.fields.phonePersonal") ?? "Tél. perso"}</Label>
                    <Input {...register("phonePersonal")} disabled={!isEditable} />
                  </div>
                  <div className="space-y-2">
                    <Label>
                      {t("employees.fields.emailWork") ?? "Email pro"} *
                    </Label>
                    <Input {...register("emailWork")} disabled={!isEditable} type="email" />
                    {errors.emailWork && (
                      <p className="text-xs text-danger-500">{errors.emailWork.message}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label>{t("employees.fields.emailPersonal") ?? "Email perso"}</Label>
                    <Input {...register("emailPersonal")} disabled={!isEditable} type="email" />
                    {errors.emailPersonal && (
                      <p className="text-xs text-danger-500">{errors.emailPersonal.message}</p>
                    )}
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>

            {/* Informations personnelles */}
            <Collapsible
              open={openSections.perso}
              onOpenChange={(v) =>
                setOpenSections((s) => ({ ...s, perso: v }))
              }
            >
              <CollapsibleTrigger className="flex w-full items-center justify-between rounded-lg border bg-card p-4 text-left hover:bg-accent/50">
                <span className="font-semibold">
                  {t("employees.fields.personal") ?? "Informations personnelles"}
                </span>
                {openSections.perso ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </CollapsibleTrigger>
              <CollapsibleContent className="p-4 pt-2">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="space-y-2">
                    <Label>{t("employees.fields.maritalStatus") ?? "Situation familiale"}</Label>
                    <SelectField
                      value={watch("maritalStatus")}
                      onChange={(v) =>
                        register("maritalStatus").onChange({ target: { value: v } } as never)
                      }
                      options={toOptions(refSitFam)}
                      disabled={!isEditable}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("employees.fields.nbChildren") ?? "Nombre d'enfants"}</Label>
                    <Input {...register("nbChildren")} disabled={!isEditable} type="number" min={0} />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("employees.fields.photoUrl") ?? "Photo"}</Label>
                    <Input {...register("photoUrl")} disabled={!isEditable} placeholder="URL photo" />
                  </div>
                  <div className="flex items-center gap-3 pt-6">
                    <Switch
                      checked={watch("disabilityFlag") ?? false}
                      onCheckedChange={(v) =>
                        register("disabilityFlag").onChange({ target: { value: v } } as never)
                      }
                      disabled={!isEditable}
                    />
                    <Label>{t("employees.fields.disabilityFlag") ?? "Travailleur handicapé"}</Label>
                  </div>
                  {disabilityFlag && (
                    <div className="space-y-2">
                      <Label>{t("employees.fields.disabilityDate") ?? "Date reconnaissance"} *</Label>
                      <DatePickerField
                        value={watch("disabilityDate")}
                        onChange={(v) =>
                          register("disabilityDate").onChange({ target: { value: v } } as never)
                        }
                        disabled={!isEditable}
                      />
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label>{t("employees.fields.preferredLang") ?? "Langue préférée"}</Label>
                    <SelectField
                      value={watch("preferredLangId")}
                      onChange={(v) =>
                        register("preferredLangId").onChange({ target: { value: v } } as never)
                      }
                      options={toOptions(refLangue)}
                      disabled={!isEditable}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("employees.fields.status") ?? "Statut salarié"}</Label>
                    <SelectField
                      value={watch("status")}
                      onChange={(v) =>
                        register("status").onChange({ target: { value: v } } as never)
                      }
                      options={toOptions(refStatutSal)}
                      disabled={!isEditable}
                    />
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>
          </TabsContent>

          <TabsContent value="contracts" className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">
                {t("employees.contracts.title") ?? "Contrats"}
              </h3>
              {isEditable && (
                <Button onClick={() => setShowContractModal(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  {t("employees.contracts.add") ?? "Ajouter un contrat"}
                </Button>
              )}
            </div>

            {contracts && contracts.length > 0 ? (
              <div className="space-y-6">
                {contracts.map((c) => (
                  <ContractWorkflowCard
                    key={c.contractId}
                    contract={c}
                    isEditable={isEditable}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-lg border bg-card p-8 text-center text-muted-foreground">
                {t("employees.contracts.empty") ?? "Aucun contrat"}
              </div>
            )}
          </TabsContent>

          <TabsContent value="situation" className="space-y-6">
            <SituationForm
              employeeId={id}
              contractId={contracts?.[0]?.contractId}
              disabled={!isEditable}
            />
            <Separator />
            <h3 className="text-lg font-semibold">
              {t("employees.situation.history") ?? "Historique des situations"}
            </h3>
            <SituationTimeline
              contractId={contracts?.[0]?.contractId}
            />
          </TabsContent>

          <TabsContent value="paie" className="space-y-6">
            {id && id !== "new" ? (
              <EmployeePayslipHistory employeeId={id} />
            ) : (
              <div className="rounded-lg border bg-card p-8 text-center text-muted-foreground">
                Enregistrez le salarié pour voir son historique de paie.
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>

      {id && (
        <ContractFormModal
          open={showContractModal}
          onOpenChange={setShowContractModal}
          employeeId={id}
        />
      )}
    </div>
  )
}

function ContractWorkflowCard({
  contract,
  isEditable,
}: {
  contract: Contract
  isEditable: boolean
}) {
  const { workflow } = useWorkflowForContract(contract.contractId)
  const hasWorkflow = !!workflow && contract.wfStatus != null

  const steps = [
    { id: "SAISIE", label: "Saisie", actor: "RH_GESTIONNAIRE", actorRole: "RH_GESTIONNAIRE" },
    { id: "VALID_N1", label: "Validation N+1", actor: "MANAGER", actorRole: "MANAGER" },
    { id: "VALID_DRH", label: "Validation DRH", actor: "DRH", actorRole: "DRH" },
    { id: "SIGNE", label: "Signature", actor: "SIGNATAIRE", actorRole: "SIGNATAIRE" },
    { id: "DONE", label: "Terminé", actor: "Système", actorRole: "Système" },
  ]

  const history = hasWorkflow
    ? [
        {
          stepId: workflow!.step.stepId,
          stepLabel: workflow!.step.stepLabel,
          actorRole: workflow!.step.actorRole,
          action: workflow!.step.action,
          comment: workflow!.step.comment,
          completedAt: workflow!.step.completedAt,
        },
      ]
    : []

  return (
    <div className="rounded-lg border bg-card">
      {/* Contract info */}
      <div className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="font-mono text-xs">{contract.ctrNumber}</span>
            <BadgeField value={contract.ctrTypeId} mapName="CTR_TYPE" />
            <span className="text-sm text-muted-foreground">
              {formatDateFR(contract.startDate)}
              {contract.expectedEndDate && ` → ${formatDateFR(contract.expectedEndDate)}`}
            </span>
            <BadgeField value={contract.ctrStatus} mapName="CTR_STATUS" />
          </div>
          {hasWorkflow && (
            <span className="rounded-full bg-accent-500/10 px-2 py-0.5 text-xs font-medium text-accent-600">
              Workflow en cours
            </span>
          )}
        </div>
      </div>

      {/* Workflow overlay if pending */}
      {hasWorkflow && workflow!.instance.status === "PENDING" && (
        <div className="border-t bg-muted/20 p-4">
          <div className="mb-4 rounded-md bg-yellow-50 p-3 text-sm text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-400">
            <strong>Contrat en cours de validation</strong> — Les modifications sont désactivées jusqu'à la fin du workflow.
          </div>
          <WorkflowStepper
            steps={steps}
            currentStepId={workflow!.instance.currentStep}
            stepHistory={[
              {
                stepId: workflow!.step.stepId,
                completedAt: workflow!.step.completedAt,
                actorRole: workflow!.step.actorRole,
                dueDate: workflow!.step.dueDate,
              },
            ]}
          />
          <div className="mt-4">
            <WorkflowActions
              instance={workflow!.instance}
              step={workflow!.step}
            />
          </div>
          <div className="mt-4">
            <WorkflowHistory history={history} />
          </div>
        </div>
      )}

      {/* Simple contract display without workflow */}
      {!hasWorkflow && isEditable && (
        <div className="border-t p-4">
          <span className="text-sm text-muted-foreground">Aucun workflow associé</span>
        </div>
      )}
    </div>
  )
}
