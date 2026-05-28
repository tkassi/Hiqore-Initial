const messages: Record<string, Record<string, string>> = {
  fr: {
    "auth.invalid_credentials": "Identifiants invalides",
    "auth.mfa_required": "Authentification à deux facteurs requise",
    "auth.mfa_invalid": "Code MFA invalide",
    "auth.unauthorized": "Non autorisé",
    "auth.forbidden": "Accès interdit",
    "common.not_found": "Ressource introuvable",
    "common.validation_error": "Erreur de validation",
  },
  en: {
    "auth.invalid_credentials": "Invalid credentials",
    "auth.mfa_required": "Two-factor authentication required",
    "auth.mfa_invalid": "Invalid MFA code",
    "auth.unauthorized": "Unauthorized",
    "auth.forbidden": "Forbidden",
    "common.not_found": "Resource not found",
    "common.validation_error": "Validation error",
  },
};

export function t(key: string, locale = "fr"): string {
  return messages[locale]?.[key] ?? messages.fr?.[key] ?? key;
}
