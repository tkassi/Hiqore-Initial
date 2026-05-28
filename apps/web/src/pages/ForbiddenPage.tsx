import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Home, ShieldAlert } from "lucide-react"

export default function ForbiddenPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()

  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center">
      <ShieldAlert className="h-16 w-16 text-danger-500 mb-4" />
      <h1 className="text-4xl font-bold text-foreground">403</h1>
      <p className="mt-2 text-lg text-muted-foreground">
        {t("errors:forbidden")}
      </p>
      <Button className="mt-6" onClick={() => navigate("/dashboard")}>
        <Home className="mr-2 h-4 w-4" />
        {t("common:back")}
      </Button>
    </div>
  )
}
