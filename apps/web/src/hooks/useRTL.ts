import { useEffect } from "react"
import { useTranslation } from "react-i18next"

export function useRTL() {
  const { i18n } = useTranslation()

  const langParam = new URLSearchParams(window.location.search).get("lang")

  useEffect(() => {
    if (langParam) {
      i18n.changeLanguage(langParam)
    }
  }, [langParam, i18n])

  useEffect(() => {
    const isRTL = i18n.language === "ar"
    document.documentElement.dir = isRTL ? "rtl" : "ltr"
    document.documentElement.lang = i18n.language
    document.documentElement.classList.toggle("rtl", isRTL)
    document.body.classList.toggle("direction-rtl", isRTL)
  }, [i18n.language])

  return { isRTL: i18n.language === "ar" }
}
