import { useSituations } from "@/api/situation.api"
import { useReferenceValues } from "@/api/reference.api"
import { Timeline } from "@/components/common/Timeline"
import { formatDateFR } from "@/lib/date-utils"


interface SituationTimelineProps {
  contractId?: string
}

export function SituationTimeline({ contractId }: SituationTimelineProps) {
  const { data: situations, isLoading } = useSituations(contractId)
  const { data: refReason } = useReferenceValues("REF_REASON_SIT")
  const { data: refDept } = useReferenceValues("REF_DEPARTMENT")

  if (isLoading) {
    return (
      <div className="py-8 text-center text-muted-foreground">
        Chargement de l'historique...
      </div>
    )
  }

  if (!situations || situations.length === 0) {
    return (
      <div className="py-8 text-center text-muted-foreground">
        Aucune situation enregistrée.
      </div>
    )
  }

  const reasonMap: Record<string, string> = {}
  refReason?.forEach((r) => {
    reasonMap[r.refCode] = r.refLabelKey
  })

  const deptMap: Record<string, string> = {}
  refDept?.forEach((d) => {
    deptMap[d.refCode] = d.refLabelKey
  })

  const items = [...situations]
    .sort(
      (a, b) =>
        new Date(b.effectiveDate).getTime() -
        new Date(a.effectiveDate).getTime()
    )
    .map((sit) => ({
      id: sit.sitId,
      date: formatDateFR(sit.effectiveDate),
      title: reasonMap[sit.reasonId ?? ""] ?? sit.reasonId ?? "Situation",
      description: `${deptMap[sit.departmentId ?? ""] ?? sit.departmentId ?? ""}${sit.jobPositionId ? ` — ${sit.jobPositionId}` : ""}${sit.baseSalary ? ` — ${sit.baseSalary} €` : ""}`,
      color: sit.reasonId ?? undefined,
    }))

  return <Timeline items={items} />
}
