import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Home, AlertTriangle } from "lucide-react"

export default function NotFoundPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()

  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center">
      <AlertTriangle className="h-16 w-16 text-accent-500 mb-4" />
      <h1 className="text-4xl font-bold text-foreground">404</h1>
      <p className="mt-2 text-lg text-muted-foreground">
        {t("errors:notFound")}
      </p>
      <Button className="mt-6" onClick={() => navigate("/dashboard")}>
        <Home className="mr-2 h-4 w-4" />
        {t("common:back")}
      </Button>
    </div>
  )
}
