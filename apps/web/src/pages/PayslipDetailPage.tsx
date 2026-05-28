import { useState } from "react"
import { useParams, useNavigate, useSearchParams } from "react-router-dom"
import { useTranslation } from "react-i18next"
import {
  ArrowLeft,
  CheckCircle,
  Send,
  Banknote,
  Trash2,
  Calculator,
  RotateCcw,
  FileDown,
} from "lucide-react"
import {
  usePayslip,
  useValidatePayslip,
  useSendPayslip,
  usePayPayslip,
  useDeletePayslip,
  useRegeneratePayslip,
} from "@/api/payslip.api"
import { usePermissions } from "@/hooks/usePermissions"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { PayslipStatusBadge } from "@/components/payslip/PayslipStatusBadge"
import { PayslipLineTable } from "@/components/payslip/PayslipLineTable"
import { PayslipTimeline } from "@/components/payslip/PayslipTimeline"
import { PayslipSummaryCard, type SummaryLine } from "@/components/payslip/PayslipSummaryCard"
import { formatDateFR } from "@/lib/date-utils"

function formatCurrency(amount: string | null | undefined) {
  if (!amount) return "—"
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
  }).format(Number(amount))
}

export default function PayslipDetailPage() {
  const { t } = useTranslation("paie")
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { canCreatePayslip, canValidatePayslip, isPayslipReadOnly, role } = usePermissions()

  const mode = searchParams.get("mode") === "edit" ? "edit" : "view"

  const [deleteId, setDeleteId] = useState<string | null>(null)

  const { data: payslip, isLoading } = usePayslip(id)
  const validateMutation = useValidatePayslip()
  const sendMutation = useSendPayslip()
  const payMutation = usePayPayslip()
  const deleteMutation = useDeletePayslip()
  const regenerateMutation = useRegeneratePayslip()

  const isEditable = mode === "edit" && !isPayslipReadOnly(payslip?.status) && canCreatePayslip()

  const summaryLines: SummaryLine[] = [
    { label: t("salaire_base"), amount: Number(payslip?.baseSalary ?? 0), type: "gain" },
    { label: t("brut"), amount: Number(payslip?.grossSalary ?? 0), type: "gain", isSubtotal: true },
    { label: t("cotisations_salariales"), amount: Number(payslip?.totalDeductions ?? 0), type: "deduction" },
    { label: t("net_imposable"), amount: Number(payslip?.taxableNet ?? 0), type: "neutral", isSubtotal: true },
    { label: t("IMPOT"), amount: Number(payslip?.taxWithheld ?? 0), type: "deduction" },
    { label: t("net_a_payer"), amount: Number(payslip?.netPay ?? 0), type: "neutral", isTotal: true },
  ]

  const handleDelete = () => {
    if (!deleteId) return
    deleteMutation.mutate(deleteId, {
      onSuccess: () => navigate("/paie/bullets"),
    })
  }

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary-500 border-t-transparent" />
      </div>
    )
  }

  if (!payslip) {
    return (
      <div className="flex h-[60vh] items-center justify-center text-muted-foreground">
        Bulletin introuvable.
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => navigate("/paie/bullets")}>
              <ArrowLeft className="h-4 w-4 mr-1" />
              {t("bulletins")}
            </Button>
            <span className="text-muted-foreground">|</span>
            <h1 className="text-lg font-bold">
              {t("bulletin")} {payslip.period}
            </h1>
            <PayslipStatusBadge status={payslip.status} />
          </div>
          <div className="flex items-center gap-2">
            {payslip.status === "DRAFT" && canValidatePayslip() && (
              <Button onClick={() => validateMutation.mutate(payslip.payslipId)} disabled={validateMutation.isPending}>
                <CheckCircle className="mr-2 h-4 w-4" />
                {t("valider")}
              </Button>
            )}
            {payslip.status === "VALIDATED" && canValidatePayslip() && (
              <Button onClick={() => sendMutation.mutate(payslip.payslipId)} disabled={sendMutation.isPending}>
                <Send className="mr-2 h-4 w-4" />
                {t("envoyer")}
              </Button>
            )}
            {payslip.status === "SENT" && canValidatePayslip() && (
              <Button onClick={() => payMutation.mutate(payslip.payslipId)} disabled={payMutation.isPending}>
                <Banknote className="mr-2 h-4 w-4" />
                {t("payer")}
              </Button>
            )}
            {payslip.status === "DRAFT" && canCreatePayslip() && (
              <>
                <Button variant="outline" onClick={() => navigate(`/paie/simulation?employeeId=${payslip.employeeId}&period=${payslip.period}`)}>
                  <Calculator className="mr-2 h-4 w-4" />
                  {t("simuler")}
                </Button>
                <Button variant="outline" onClick={() => regenerateMutation.mutate(payslip.payslipId)} disabled={regenerateMutation.isPending}>
                  <RotateCcw className="mr-2 h-4 w-4" />
                  {t("recalculer")}
                </Button>
                <Button variant="destructive" onClick={() => setDeleteId(payslip.payslipId)}>
                  <Trash2 className="mr-2 h-4 w-4" />
                  {t("supprimer")}
                </Button>
              </>
            )}
            <Button variant="outline">
              <FileDown className="mr-2 h-4 w-4" />
              PDF
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Colonne gauche — Détail */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t("resultat_simulation")}</CardTitle>
              </CardHeader>
              <CardContent>
                {role === "RH_GESTIONNAIRE" ? (
                  <div className="text-center text-muted-foreground py-8">---</div>
                ) : (
                  <PayslipSummaryCard lines={summaryLines} />
                )}
              </CardContent>
            </Card>

            <div>
              <h3 className="mb-3 text-lg font-semibold">Détail des lignes</h3>
              <PayslipLineTable lines={payslip.lines} />
            </div>
          </div>

          {/* Colonne droite — Infos */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t("employee_card")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-3">
                  {payslip.employee?.photoUrl ? (
                    <img
                      src={payslip.employee.photoUrl}
                      alt=""
                      className="h-12 w-12 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-sm font-bold">
                      {payslip.employee?.firstName?.[0]}
                      {payslip.employee?.birthLastName?.[0]}
                    </div>
                  )}
                  <div>
                    <p className="font-medium">
                      {payslip.employee?.firstName} {payslip.employee?.birthLastName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {payslip.employee?.employeeNumber}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t("contract_card")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t("salaire_base")}</span>
                  <span className="tabular-nums">{formatCurrency(payslip.baseSalary)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Taux d&apos;activité</span>
                  <span className="tabular-nums">{payslip.activityRate}%</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t("history_card")}</CardTitle>
              </CardHeader>
              <CardContent>
                <PayslipTimeline payslip={payslip} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t("documents_card")}</CardTitle>
              </CardHeader>
              <CardContent>
                <Button variant="outline" className="w-full" disabled={payslip.status !== "PAID"}>
                  <FileDown className="mr-2 h-4 w-4" />
                  {t("download_pdf")}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <Dialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("confirm_delete")}</DialogTitle>
            <DialogDescription>{t("delete_desc")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>
              {t("cancel")}
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleteMutation.isPending}>
              {deleteMutation.isPending ? "..." : t("delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
