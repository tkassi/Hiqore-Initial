import { useTranslation } from "react-i18next"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function SettingsPage() {
  const { t } = useTranslation()

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t("common:settings")}</h1>
      <Card>
        <CardHeader>
          <CardTitle>{t("common:profile")}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Paramètres du profil (placeholder)</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t("common:language")}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Langue de l'interface (placeholder)</p>
        </CardContent>
      </Card>
    </div>
  )
}
