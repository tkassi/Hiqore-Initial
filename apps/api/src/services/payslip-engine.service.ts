import type { PayslipLine } from "@hiqore/shared-types";
import { randomUUID } from "node:crypto";
import { yearsOfSeniority } from "../utils/payroll.js";
import {
  evaluateCondition,
  evaluateFormula,
  type CalcContext,
} from "../utils/expression-parser.js";

export interface PayslipRuleInput {
  ruleId?: string;
  name: string;
  nameKey: string;
  type: string;
  condition?: string | null;
  formula: string;
  isEmployer?: boolean;
  priority: number;
}

export interface CalculationOverrides {
  baseSalary?: number;
  activityRate?: number;
  seniorityYears?: number;
  hoursWorked?: number;
  overtimeHours?: number;
  ssCeiling?: number;
}

export interface PayslipCalcInput {
  baseSalary: number;
  activityRate: number;
  seniorityDate: string;
  referenceDate: Date;
  rules: PayslipRuleInput[];
  overrides?: CalculationOverrides;
  smicAmount?: number;
  ssCeiling?: number;
}

export interface PayslipCalcResult {
  lines: PayslipLine[];
  grossSalary: number;
  totalDeductions: number;
  totalEmployer: number;
  taxableNet: number;
  taxWithheld: number;
  netPay: number;
  calculationLog: Record<string, unknown>[];
}

function mapLineType(
  ruleType: string,
): PayslipLine["type"] {
  switch (ruleType) {
    case "BASE":
      return "BASE";
    case "GAIN":
      return "GAIN";
    case "DEDUCTION":
      return "DEDUCTION";
    case "CONTRIBUTION_SAL":
      return "CONTRIBUTION_SAL";
    case "CONTRIBUTION_PAT":
      return "CONTRIBUTION_PAT";
    case "TAX":
      return "TAX";
    default:
      return "GAIN";
  }
}

function applyRuleToContext(ctx: CalcContext, ruleType: string, amount: number): void {
  switch (ruleType) {
    case "BASE":
    case "GAIN":
      ctx.grossSalary = (ctx.grossSalary ?? 0) + amount;
      break;
    case "DEDUCTION":
    case "CONTRIBUTION_SAL":
      ctx.totalDeductions = (ctx.totalDeductions ?? 0) + amount;
      break;
    case "CONTRIBUTION_PAT":
      ctx.totalEmployer = (ctx.totalEmployer ?? 0) + amount;
      break;
    case "TAX":
      ctx.taxWithheld = (ctx.taxWithheld ?? 0) + amount;
      break;
    case "NET":
      ctx.netPay = amount;
      break;
  }
}

export function calculatePayslip(input: PayslipCalcInput): PayslipCalcResult {
  const seniorityYears =
    input.overrides?.seniorityYears ??
    yearsOfSeniority(input.seniorityDate, input.referenceDate);

  const ctx: CalcContext = {
    baseSalary: input.overrides?.baseSalary ?? input.baseSalary,
    activityRate: input.overrides?.activityRate ?? input.activityRate,
    seniorityYears,
    grossSalary: 0,
    ssCeiling: input.overrides?.ssCeiling ?? input.ssCeiling ?? 3864,
    hoursWorked: input.overrides?.hoursWorked ?? 151.67,
    overtimeHours: input.overrides?.overtimeHours ?? 0,
    totalDeductions: 0,
    totalEmployer: 0,
    taxWithheld: 0,
    taxableNet: 0,
    netPay: 0,
    SMIC: input.smicAmount ?? 1766.92,
  };

  const sortedRules = [...input.rules].sort((a, b) => a.priority - b.priority);
  const lines: PayslipLine[] = [];
  const calculationLog: Record<string, unknown>[] = [];
  let order = 0;

  for (const rule of sortedRules) {
    const logEntry: Record<string, unknown> = {
      rule: rule.name,
      nameKey: rule.nameKey,
      type: rule.type,
      priority: rule.priority,
    };

    if (rule.type === "TAX") {
      ctx.taxableNet = Math.max(0, (ctx.grossSalary ?? 0) - (ctx.totalDeductions ?? 0));
    }

    if (rule.condition?.trim()) {
      try {
        const passes = evaluateCondition(rule.condition, ctx);
        logEntry.condition = rule.condition;
        logEntry.conditionResult = passes;
        if (!passes) {
          calculationLog.push(logEntry);
          continue;
        }
      } catch (err) {
        logEntry.error = err instanceof Error ? err.message : String(err);
        calculationLog.push(logEntry);
        continue;
      }
    }

    try {
      const amount = evaluateFormula(rule.formula, ctx);
      logEntry.formula = rule.formula;
      logEntry.amount = amount;

      if (amount !== 0) {
        const lineType = mapLineType(rule.type);
        lines.push({
          id: randomUUID(),
          code: rule.name,
          labelKey: rule.nameKey,
          type: lineType,
          amount,
          order: order++,
        });
        applyRuleToContext(ctx, rule.type, amount);
      }
    } catch (err) {
      logEntry.error = err instanceof Error ? err.message : String(err);
    }

    calculationLog.push(logEntry);
  }

  ctx.taxableNet = Math.max(0, (ctx.grossSalary ?? 0) - (ctx.totalDeductions ?? 0));

  const grossSalary = round2(ctx.grossSalary ?? 0);
  const totalDeductions = round2(ctx.totalDeductions ?? 0);
  const totalEmployer = round2(ctx.totalEmployer ?? 0);
  const taxWithheld = round2(ctx.taxWithheld ?? 0);
  const taxableNet = round2(ctx.taxableNet);
  const netPay = round2(grossSalary - totalDeductions - taxWithheld);

  return {
    lines,
    grossSalary,
    totalDeductions,
    totalEmployer,
    taxableNet,
    taxWithheld,
    netPay,
    calculationLog,
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function periodString(month: number, year: number): string {
  return `${year}-${String(month).padStart(2, "0")}`;
}

export function lastDayOfMonth(month: number, year: number): string {
  const d = new Date(Date.UTC(year, month, 0));
  return d.toISOString().slice(0, 10);
}
