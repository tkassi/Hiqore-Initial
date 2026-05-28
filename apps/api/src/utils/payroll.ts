export function yearsOfSeniority(seniorityDate: string, referenceDate = new Date()): number {
  const start = new Date(`${seniorityDate}T00:00:00Z`);
  const diffMs = referenceDate.getTime() - start.getTime();
  if (diffMs <= 0) return 0;
  return diffMs / (365.25 * 24 * 60 * 60 * 1000);
}

export function computeSeniorityBonus(baseSalary: string, seniorityDate: string): string {
  const years = yearsOfSeniority(seniorityDate);
  const base = parseFloat(baseSalary);
  if (Number.isNaN(base)) return "0.00";
  return (base * years * 0.005).toFixed(2);
}

export function computeGrossTotal(baseSalary: string, seniorityBonus: string): string {
  const base = parseFloat(baseSalary);
  const bonus = parseFloat(seniorityBonus);
  if (Number.isNaN(base)) return seniorityBonus;
  return (base + (Number.isNaN(bonus) ? 0 : bonus)).toFixed(2);
}
