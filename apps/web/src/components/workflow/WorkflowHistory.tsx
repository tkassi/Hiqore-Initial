import { format } from "date-fns"
import { fr } from "date-fns/locale"
import { cn } from "@/lib/utils"
import { User, CheckCircle, XCircle, HelpCircle, FileSignature, Send } from "lucide-react"
import { Badge } from "@/components/ui/badge"

interface HistoryItem {
  stepId: string
  stepLabel: string
  actorRole: string | null
  action: string | null
  comment: string | null
  completedAt: string | null
}

interface WorkflowHistoryProps {
  history: HistoryItem[]
}

const actionIcons: Record<string, React.ReactNode> = {
  APPROVE: <CheckCircle className="h-4 w-4 text-success-500" />,
  REJECT: <XCircle className="h-4 w-4 text-danger-500" />,
  ASK_INFO: <HelpCircle className="h-4 w-4 text-accent-500" />,
  SIGN: <FileSignature className="h-4 w-4 text-secondary-500" />,
  SUBMIT: <Send className="h-4 w-4 text-primary-500" />,
}

const actionLabels: Record<string, string> = {
  APPROVE: "Approuvé",
  REJECT: "Rejeté",
  ASK_INFO: "Info demandée",
  SIGN: "Signé",
  SUBMIT: "Soumis",
}

const actionBadgeVariants: Record<string, "success" | "destructive" | "warning" | "secondary" | "default"> = {
  APPROVE: "success",
  REJECT: "destructive",
  ASK_INFO: "warning",
  SIGN: "secondary",
  SUBMIT: "default",
}

export function WorkflowHistory({ history }: WorkflowHistoryProps) {
  if (history.length === 0) {
    return (
      <div className="py-4 text-center text-sm text-muted-foreground">
        Aucune action enregistrée.
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <h4 className="text-sm font-semibold text-muted-foreground">
        Historique des actions
      </h4>
      <div className="space-y-3">
        {history.map((item, index) => (
          <div
            key={`${item.stepId}-${index}`}
            className={cn(
              "flex gap-3 rounded-lg border bg-card p-3",
              index === 0 && "border-l-4 border-l-primary-500"
            )}
          >
            <div className="mt-0.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted">
                {actionIcons[item.action ?? ""] ?? <User className="h-4 w-4" />}
              </div>
            </div>
            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{item.stepLabel}</span>
                  {item.action && (
                    <Badge variant={actionBadgeVariants[item.action] ?? "default"}>
                      {actionLabels[item.action] ?? item.action}
                    </Badge>
                  )}
                </div>
                {item.completedAt && (
                  <span className="text-xs text-muted-foreground">
                    {format(new Date(item.completedAt), "dd/MM/yyyy HH:mm", { locale: fr })}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <User className="h-3 w-3" />
                <span>{item.actorRole ?? "Système"}</span>
              </div>
              {item.comment && (
                <p className="rounded bg-muted/50 p-2 text-sm italic text-muted-foreground">
                  "{item.comment}"
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
