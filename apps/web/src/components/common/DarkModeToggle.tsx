import { Moon, Sun } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useDarkMode } from "@/hooks/useDarkMode"

export function DarkModeToggle() {
  const { isDark, toggle } = useDarkMode()

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      title={isDark ? "Passer en mode clair" : "Passer en mode sombre"}
    >
      {isDark ? (
        <Sun className="h-5 w-5 text-accent-500" />
      ) : (
        <Moon className="h-5 w-5 text-primary-500" />
      )}
    </Button>
  )
}
