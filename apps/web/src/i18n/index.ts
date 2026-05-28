import i18n from "i18next"
import { initReactI18next } from "react-i18next"
import LanguageDetector from "i18next-browser-languagedetector"
import HttpApi from "i18next-http-backend"

// Import all locales statically for the POC (avoids needing a backend for translations)
import frCommon from "./locales/fr/common.json"
import frRh from "./locales/fr/rh.json"
import frValidation from "./locales/fr/validation.json"
import frErrors from "./locales/fr/errors.json"
import frWorkflow from "./locales/fr/workflow.json"
import frDashboard from "./locales/fr/dashboard.json"
import frPaie from "./locales/fr/paie.json"

import enCommon from "./locales/en/common.json"
import enRh from "./locales/en/rh.json"
import enValidation from "./locales/en/validation.json"
import enErrors from "./locales/en/errors.json"
import enWorkflow from "./locales/en/workflow.json"
import enDashboard from "./locales/en/dashboard.json"
import enPaie from "./locales/en/paie.json"

import arCommon from "./locales/ar/common.json"
import arRh from "./locales/ar/rh.json"
import arValidation from "./locales/ar/validation.json"
import arErrors from "./locales/ar/errors.json"
import arWorkflow from "./locales/ar/workflow.json"
import arDashboard from "./locales/ar/dashboard.json"
import arPaie from "./locales/ar/paie.json"

const resources = {
  fr: {
    common: frCommon,
    rh: frRh,
    validation: frValidation,
    errors: frErrors,
    workflow: frWorkflow,
    dashboard: frDashboard,
    paie: frPaie,
  },
  en: {
    common: enCommon,
    rh: enRh,
    validation: enValidation,
    errors: enErrors,
    workflow: enWorkflow,
    dashboard: enDashboard,
    paie: enPaie,
  },
  ar: {
    common: arCommon,
    rh: arRh,
    validation: arValidation,
    errors: arErrors,
    workflow: arWorkflow,
    dashboard: arDashboard,
    paie: arPaie,
  },
}

i18n
  .use(HttpApi)
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: "fr",
    defaultNS: "common",
    fallbackNS: ["rh", "dashboard", "workflow", "validation", "errors", "paie"],
    ns: ["common", "rh", "validation", "errors", "workflow", "dashboard", "paie"],
    detection: {
      order: ["localStorage", "navigator"],
      caches: ["localStorage"],
      lookupLocalStorage: "hiqore-lang",
    },
    interpolation: {
      escapeValue: false,
    },
  })

export default i18n
