import { useState } from "react"
import { useTranslation } from "react-i18next"
import { useWorkflowAction } from "@/api/workflow.api"
import { usePermissions } from "@/hooks/usePermissions"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import type { WorkflowInstance, WorkflowStep } from "@/api/workflow.api"
import { CheckCircle, XCircle, HelpCircle, FileSignature } from "lucide-react"

interface WorkflowActionsProps {
  instance: WorkflowInstance
  step: WorkflowStep
  onActionDone?: () => void
}

export function WorkflowActions({
  instance,
  step,
  onActionDone,
}: WorkflowActionsProps) {
  const { t } = useTranslation()
  const { role } = usePermissions()
  const mutation = useWorkflowAction()

  const [showRejectDialog, setShowRejectDialog] = useState(false)
  const [rejectReason, setRejectReason] = useState("")
  const canAct = step.actorRole === role || step.actorRole === "MANAGER"

  const handleAction = (action: string) => {
    if (action === "REJECT") {
      setShowRejectDialog(true)
      return
    }

    mutation.mutate(
      {
        instanceId: instance.id,
        stepId: step.id,
        action: action as "APPROVE" | "SUBMIT" | "SIGN" | "ASK_INFO",
      },
      { onSuccess: onActionDone }
    )
  }

  const handleRejectConfirm = () => {
    if (!rejectReason.trim()) return
    mutation.mutate(
      {
        instanceId: instance.id,
        stepId: step.id,
        action: "REJECT",
        comment: rejectReason,
      },
      {
        onSuccess: () => {
          setShowRejectDialog(false)
          setRejectReason("")
          onActionDone?.()
        },
      }
    )
  }

  if (!canAct || step.status !== "PENDING") {
    return (
      <div className="rounded-lg border bg-muted/30 p-4 text-sm text-muted-foreground">
        {t("workflow.noAction") ?? "Aucune action disponible pour votre rôle sur cette étape."}
      </div>
    )
  }

  const actions: { key: string; label: string; variant: "default" | "destructive" | "outline"; icon: React.ReactNode; color?: string }[] = []

  if (step.stepId === "SAISIE") {
    actions.push({
      key: "SUBMIT",
      label: t("workflow.actions.submit") ?? "Soumettre",
      variant: "default",
      icon: <CheckCircle className="h-4 w-4" />,
      color: "bg-success-500 hover:bg-success-600",
    })
  }

  if (step.stepId === "VALID_N1" || step.stepId === "VALID_DRH") {
    actions.push({
      key: "APPROVE",
      label: t("workflow.actions.approve") ?? "Approuver",
      variant: "default",
      icon: <CheckCircle className="h-4 w-4" />,
      color: "bg-success-500 hover:bg-success-600",
    })
    actions.push({
      key: "REJECT",
      label: t("workflow.actions.reject") ?? "Rejeter",
      variant: "destructive",
      icon: <XCircle className="h-4 w-4" />,
    })
    if (step.stepId === "VALID_N1") {
      actions.push({
        key: "ASK_INFO",
        label: t("workflow.actions.askInfo") ?? "Demander info",
        variant: "outline",
        icon: <HelpCircle className="h-4 w-4" />,
        color: "border-accent-500 text-accent-500 hover:bg-accent-50",
      })
    }
  }

  if (step.stepId === "SIGNE") {
    actions.push({
      key: "SIGN",
      label: t("workflow.actions.sign") ?? "Signer",
      variant: "default",
      icon: <FileSignature className="h-4 w-4" />,
      color: "bg-secondary-500 hover:bg-secondary-600",
    })
  }

  return (
    <div className="flex flex-wrap gap-2">
      {actions.map((action) => (
        <Button
          key={action.key}
          variant={action.variant}
          className={action.color}
          onClick={() => handleAction(action.key)}
          disabled={mutation.isPending}
        >
          {action.icon}
          <span className="ml-2">{action.label}</span>
        </Button>
      ))}

      <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t("workflow.rejectTitle") ?? "Motif du rejet"}
            </DialogTitle>
            <DialogDescription>
              {t("workflow.rejectDesc") ??
                "Veuillez indiquer le motif du rejet. Cette information sera communiquée au demandeur."}
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder={t("workflow.rejectPlaceholder") ?? "Motif du rejet..."}
            rows={4}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRejectDialog(false)}>
              {t("common.cancel") ?? "Annuler"}
            </Button>
            <Button
              variant="destructive"
              onClick={handleRejectConfirm}
              disabled={!rejectReason.trim() || mutation.isPending}
            >
              {mutation.isPending
                ? t("common.saving") ?? "Enregistrement..."
                : t("workflow.actions.reject") ?? "Rejeter"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
