import { cn } from "@/lib/utils"

export interface TimelineItem {
  id: string
  date: string
  title: string
  description?: string
  color?: string
}

interface TimelineProps {
  items: TimelineItem[]
}

const DEFAULT_COLORS: Record<string, string> = {
  PROMO: "bg-secondary-500",
  MUT: "bg-accent-500",
  AUG: "bg-success-500",
  EMB: "bg-primary-500",
  default: "bg-muted-foreground",
}

export function Timeline({ items }: TimelineProps) {
  if (items.length === 0) {
    return (
      <div className="py-8 text-center text-sm text-muted-foreground">
        Aucun historique.
      </div>
    )
  }

  return (
    <div className="relative">
      {/* Vertical line */}
      <div className="absolute left-4 top-0 bottom-0 w-px bg-border md:left-1/2 md:-translate-x-px" />

      <div className="space-y-6">
        {items.map((item, index) => {
          const colorClass =
            DEFAULT_COLORS[item.color ?? ""] ?? DEFAULT_COLORS.default
          const isLeft = index % 2 === 0

          return (
            <div
              key={item.id}
              className={cn(
                "relative flex items-start gap-4 md:gap-0",
                "md:flex-row",
                isLeft ? "md:flex-row" : "md:flex-row-reverse"
              )}
            >
              {/* Dot */}
              <div className="absolute left-4 top-1 z-10 md:left-1/2 md:-translate-x-1/2">
                <div className={cn("h-3 w-3 rounded-full", colorClass)} />
              </div>

              {/* Content */}
              <div
                className={cn(
                  "ml-10 flex-1 md:ml-0 md:w-1/2",
                  isLeft ? "md:pr-8" : "md:pl-8"
                )}
              >
                <div className="rounded-lg border bg-card p-4 shadow-sm">
                  <div className="text-xs text-muted-foreground">
                    {item.date}
                  </div>
                  <div className="mt-1 font-medium">{item.title}</div>
                  {item.description && (
                    <div className="mt-1 text-sm text-muted-foreground">
                      {item.description}
                    </div>
                  )}
                </div>
              </div>

              {/* Spacer for opposite side */}
              <div className="hidden md:block md:w-1/2" />
            </div>
          )
        })}
      </div>
    </div>
  )
}
