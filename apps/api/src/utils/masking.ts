export function maskIban(iban: string | null | undefined): string | null {
  if (!iban) return null;
  const trimmed = iban.replace(/\s/g, "");
  if (trimmed.length <= 4) return "****";
  return `****${trimmed.slice(-4)}`;
}

export function canViewFullIban(role: string): boolean {
  return role === "ADMIN" || role === "DRH";
}
