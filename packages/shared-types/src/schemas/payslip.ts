import { z } from "zod";
import { PaginationQuerySchema } from "./common.js";

const moneyString = z.string().regex(/^\d+(\.\d{1,2})?$/);

export const PayslipLineSchema = z.object({
  id: z.string().uuid(),
  code: z.string().max(50),
  labelKey: z.string().max(100),
  type: z.enum(["GAIN", "DEDUCTION", "CONTRIBUTION_SAL", "CONTRIBUTION_PAT", "TAX", "BASE"]),
  base: z.number().optional(),
  rate: z.number().optional(),
  amount: z.number(),
  order: z.number().int(),
});

export const PayslipStatusSchema = z.enum(["DRAFT", "VALIDATED", "SENT", "PAID"]);

export const PayslipSchema = z.object({
  payslipId: z.string().uuid(),
  employeeId: z.string().uuid(),
  contractId: z.string().uuid(),
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2000).max(2100),
  period: z.string().regex(/^\d{4}-\d{2}$/),
  status: PayslipStatusSchema,
  baseSalary: moneyString,
  activityRate: moneyString,
  grossSalary: moneyString,
  taxableNet: moneyString.nullable().optional(),
  netPay: moneyString.nullable().optional(),
  totalDeductions: moneyString.nullable().optional(),
  totalEmployer: moneyString.nullable().optional(),
  taxWithheld: moneyString.nullable().optional(),
  lines: z.array(PayslipLineSchema),
  calculationLog: z.record(z.unknown()).nullable().optional(),
  generatedAt: z.string().datetime(),
  validatedAt: z.string().datetime().nullable().optional(),
  validatedBy: z.string().nullable().optional(),
  sentAt: z.string().datetime().nullable().optional(),
  paidAt: z.string().datetime().nullable().optional(),
  tenantId: z.string(),
  createdAt: z.string().datetime(),
  createdBy: z.string().nullable().optional(),
  updatedAt: z.string().datetime(),
  updatedBy: z.string().nullable().optional(),
});

export const PayslipListQuerySchema = PaginationQuerySchema.extend({
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  employeeId: z.string().uuid().optional(),
  status: PayslipStatusSchema.optional(),
});

export const PayslipCreateSchema = z.object({
  employeeId: z.string().uuid(),
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2000).max(2100),
  contractId: z.string().uuid().optional(),
  situationId: z.string().uuid().optional(),
});

export const PayslipUpdateSchema = z.object({
  lines: z.array(PayslipLineSchema).optional(),
  baseSalary: moneyString.optional(),
  activityRate: moneyString.optional(),
});

export const PayslipSimulateSchema = z.object({
  employeeId: z.string().uuid(),
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2000).max(2100),
  contractId: z.string().uuid().optional(),
  situationId: z.string().uuid().optional(),
  overrides: z
    .object({
      baseSalary: z.number().optional(),
      activityRate: z.number().optional(),
      seniorityYears: z.number().optional(),
      hoursWorked: z.number().optional(),
      overtimeHours: z.number().optional(),
      ssCeiling: z.number().optional(),
    })
    .optional(),
});

export const PayslipRuleSchema = z.object({
  ruleId: z.string().uuid().optional(),
  countryCode: z.string().max(10),
  name: z.string().max(100),
  nameKey: z.string().max(100),
  type: z.enum(["BASE", "GAIN", "DEDUCTION", "CONTRIBUTION_SAL", "CONTRIBUTION_PAT", "TAX", "NET"]),
  condition: z.string().nullable().optional(),
  formula: z.string().min(1),
  baseRef: z.string().max(50).nullable().optional(),
  rate: z.string().nullable().optional(),
  ceiling: moneyString.nullable().optional(),
  floor: moneyString.nullable().optional(),
  isEmployer: z.boolean().default(false),
  priority: z.number().int().default(0),
  active: z.boolean().default(true),
});

export const PayslipRulesReplaceSchema = z.object({
  rules: z.array(PayslipRuleSchema),
});

export const PayslipRulesQuerySchema = z.object({
  country: z.string().max(10).default("FR"),
});

export const ContributionRateSchema = z.object({
  contribId: z.string().uuid().optional(),
  countryCode: z.string().max(10),
  year: z.number().int(),
  label: z.string().max(100),
  labelKey: z.string().max(100),
  type: z.enum(["SALARIAL", "PATRONAL", "BOTH"]),
  rate: z.string(),
  ceiling: moneyString.nullable().optional(),
  baseRef: z.string().max(50),
  legalRef: z.string().nullable().optional(),
  effectiveDate: z.string().date(),
  endDate: z.string().date().nullable().optional(),
});

export const ContributionRateCreateSchema = ContributionRateSchema.omit({ contribId: true });

export const ContributionRateQuerySchema = z.object({
  country: z.string().max(10).default("FR"),
  year: z.coerce.number().int().optional(),
});

export const PayslipCalculationResultSchema = z.object({
  lines: z.array(PayslipLineSchema),
  grossSalary: z.number(),
  totalDeductions: z.number(),
  totalEmployer: z.number(),
  taxableNet: z.number(),
  taxWithheld: z.number(),
  netPay: z.number(),
  calculationLog: z.array(z.record(z.unknown())),
  baseSalary: z.number(),
  activityRate: z.number(),
  contractId: z.string().uuid(),
  situationId: z.string().uuid().nullable().optional(),
});

export type PayslipLine = z.infer<typeof PayslipLineSchema>;
export type Payslip = z.infer<typeof PayslipSchema>;
export type PayslipListQuery = z.infer<typeof PayslipListQuerySchema>;
export type PayslipCreateInput = z.infer<typeof PayslipCreateSchema>;
export type PayslipUpdateInput = z.infer<typeof PayslipUpdateSchema>;
export type PayslipSimulateInput = z.infer<typeof PayslipSimulateSchema>;
export type PayslipRule = z.infer<typeof PayslipRuleSchema>;
export type ContributionRate = z.infer<typeof ContributionRateSchema>;
export type ContributionRateCreateInput = z.infer<typeof ContributionRateCreateSchema>;
