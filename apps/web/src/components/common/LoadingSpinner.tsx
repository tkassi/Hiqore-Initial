import { cn } from "@/lib/utils"

interface LoadingSpinnerProps {
  size?: "sm" | "md" | "lg"
  fullPage?: boolean
  text?: string
}

export function LoadingSpinner({
  size = "md",
  fullPage = false,
  text,
}: LoadingSpinnerProps) {
  const sizeClasses = {
    sm: "h-6 w-6 border-2",
    md: "h-10 w-10 border-4",
    lg: "h-16 w-16 border-4",
  }

  const container = fullPage
    ? "fixed inset-0 flex items-center justify-center bg-background/50 backdrop-blur-sm"
    : "flex items-center justify-center gap-3"

  return (
    <div className={cn(container)}>
      <div
        className={cn(
          "animate-spin rounded-full border-primary-500 border-t-transparent",
          sizeClasses[size]
        )}
      />
      {text && <span className="text-sm text-muted-foreground">{text}</span>}
    </div>
  )
}
