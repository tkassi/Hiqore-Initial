import { format, parse, addDays, isAfter as dateFnsIsAfter } from "date-fns"
import { fr } from "date-fns/locale"

export function formatDateFR(date: string | Date | null): string {
  if (!date) return "-"
  const d = typeof date === "string" ? new Date(date) : date
  if (Number.isNaN(d.getTime())) return String(date)
  return format(d, "dd/MM/yyyy", { locale: fr })
}

export function parseDateFR(dateStr: string): Date {
  return parse(dateStr, "dd/MM/yyyy", new Date())
}

export function addDaysToDate(date: Date, days: number): Date {
  return addDays(date, days)
}

export function isAfter(date1: Date, date2: Date): boolean {
  return dateFnsIsAfter(date1, date2)
}

export function toISODate(date: Date | null): string | null {
  if (!date) return null
  return format(date, "yyyy-MM-dd")
}

export function fromISODate(dateStr: string | null): Date | null {
  if (!dateStr) return null
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return null
  return d
}
