export function validateLuhn(nir: string): boolean {
  if (!nir || nir.length !== 15) return false
  if (!/^\d{15}$/.test(nir)) return false

  const key = nir.slice(0, 13)
  const check = parseInt(nir.slice(13), 10)

  // NIR français : clé = 97 - (numéro modulo 97)
  const num = parseInt(key, 10)
  if (Number.isNaN(num)) return false

  const expected = 97 - (num % 97)
  return expected === check
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export function validateDateRange(start: Date, end: Date): boolean {
  return end.getTime() > start.getTime()
}

export function validateIban(iban: string): boolean {
  return /^[A-Z]{2}\d{2}[A-Z0-9]{4}\d{7}(?:[A-Z0-9]?){0,16}$/i.test(
    iban.replace(/\s/g, "")
  )
}

export function maskIban(iban: string): string {
  const clean = iban.replace(/\s/g, "")
  if (clean.length <= 8) return "****"
  return clean.slice(0, 4) + " **** **** **** **** **** " + clean.slice(-4)
}

export function maskSalary(salary: number | string | null): string {
  if (salary === null || salary === undefined) return "****"
  return "****"
}

export function formatMoney(value: string | number | null): string {
  if (value === null || value === undefined) return "-"
  const num = typeof value === "string" ? parseFloat(value) : value
  if (Number.isNaN(num)) return String(value)
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
  }).format(num)
}
