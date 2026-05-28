import { useMemo } from "react"
import { format } from "date-fns"
import { fr } from "date-fns/locale"
import { cn } from "@/lib/utils"
import { Check, Clock, AlertTriangle, User, Calendar } from "lucide-react"

interface StepConfig {
  id: string
  label: string
  actor: string
  actorRole: string
}

interface WorkflowStepperProps {
  steps: StepConfig[]
  currentStepId: string | null
  stepHistory: Array<{
    stepId: string
    completedAt: string | null
    actorRole: string | null
    dueDate: string | null
  }>
}

export function WorkflowStepper({
  steps,
  currentStepId,
  stepHistory,
}: WorkflowStepperProps) {
  const currentIndex = useMemo(() => {
    if (!currentStepId) return -1
    return steps.findIndex((s) => s.id === currentStepId)
  }, [steps, currentStepId])

  const historyMap = useMemo(() => {
    const map: Record<string, (typeof stepHistory)[0]> = {}
    stepHistory.forEach((h) => {
      map[h.stepId] = h
    })
    return map
  }, [stepHistory])

  return (
    <div className="w-full">
      <div className="flex items-start justify-between">
        {steps.map((step, index) => {
          const history = historyMap[step.id]
          const stepIsPast = index < currentIndex
          const isCurrent = index === currentIndex
          const isDone = stepIsPast || (isCurrent && currentStepId === "DONE")
          const isOverdue =
            isCurrent && history?.dueDate && new Date(history.dueDate) < new Date()

          return (
            <div key={step.id} className="flex flex-1 flex-col items-center">
              {/* Connector line */}
              {index > 0 && (
                <div className="absolute left-0 right-0 top-5 -z-10 flex px-8">
                  <div
                    className={cn(
                      "h-0.5 flex-1",
                      stepIsPast || isDone
                        ? "bg-success-500"
                        : "bg-muted"
                    )}
                    style={{
                      marginLeft: `${(index - 1) * (100 / (steps.length - 1))}%`,
                      marginRight: `${(steps.length - 1 - index) * (100 / (steps.length - 1))}%`,
                      position: "absolute",
                      left: `${((index - 1) / (steps.length - 1)) * 100 + 50 / steps.length}%`,
                      right: `${(1 - index / (steps.length - 1)) * 100 + 50 / steps.length}%`,
                    }}
                  />
                </div>
              )}

              {/* Dot */}
              <div
                className={cn(
                  "relative z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all",
                  isDone
                    ? "border-success-500 bg-success-500 text-white"
                    : isCurrent
                      ? isOverdue
                        ? "border-danger-500 bg-danger-500 text-white animate-pulse"
                        : "border-accent-500 bg-accent-500 text-white"
                      : "border-muted bg-background text-muted-foreground"
                )}
              >
                {isDone ? (
                  <Check className="h-5 w-5" />
                ) : isCurrent ? (
                  <Clock className="h-5 w-5" />
                ) : (
                  <span className="text-xs font-medium">{index + 1}</span>
                )}
              </div>

              {/* Label */}
              <div className="mt-2 text-center">
                <p
                  className={cn(
                    "text-xs font-medium",
                    isCurrent
                      ? isOverdue
                        ? "text-danger-500"
                        : "text-accent-500"
                      : isDone
                        ? "text-success-600"
                        : "text-muted-foreground"
                  )}
                >
                  {step.label}
                </p>

                {/* Actor */}
                <div className="mt-1 flex items-center justify-center gap-1 text-[10px] text-muted-foreground">
                  <User className="h-3 w-3" />
                  <span>{step.actorRole}</span>
                </div>

                {/* Due date */}
                {isCurrent && history?.dueDate && (
                  <div
                    className={cn(
                      "mt-1 flex items-center justify-center gap-1 text-[10px]",
                      isOverdue ? "text-danger-500" : "text-muted-foreground"
                    )}
                  >
                    <Calendar className="h-3 w-3" />
                    <span>
                      {isOverdue ? (
                        <span className="flex items-center gap-1">
                          <AlertTriangle className="h-3 w-3" />
                          SLA dépassé
                        </span>
                      ) : (
                        `Échéance: ${format(new Date(history.dueDate), "dd/MM HH:mm", { locale: fr })}`
                      )}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
