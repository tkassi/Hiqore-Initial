import { z } from "zod";

export const DashboardPeriodQuerySchema = z.object({
  period: z.string().regex(/^\d{4}-\d{2}$/, "Format attendu: YYYY-MM"),
});

export const DashboardKPIsSchema = z.object({
  totalActive: z.number().int(),
  hiresInPeriod: z.number().int(),
  exitsInPeriod: z.number().int(),
  turnoverRate: z.number(),
  period: z.string(),
});

export const EffectifByDepartmentSchema = z.object({
  departmentId: z.string().nullable(),
  departmentLabel: z.string().nullable(),
  total: z.number().int(),
});

export const EffectifByContractTypeSchema = z.object({
  ctrTypeId: z.string(),
  total: z.number().int(),
});

export const RecentHireSchema = z.object({
  contractId: z.string().uuid(),
  employeeId: z.string().uuid(),
  firstName: z.string(),
  usageLastName: z.string(),
  startDate: z.string(),
  ctrTypeId: z.string(),
});

export const UpcomingEndDateSchema = z.object({
  contractId: z.string().uuid(),
  employeeId: z.string().uuid(),
  firstName: z.string(),
  usageLastName: z.string(),
  expectedEndDate: z.string(),
  ctrTypeId: z.string(),
});

export const DashboardRhResponseSchema = z.object({
  kpis: DashboardKPIsSchema,
  effectifByDepartment: z.array(EffectifByDepartmentSchema),
  effectifByContractType: z.array(EffectifByContractTypeSchema),
  recentHires: z.array(RecentHireSchema),
  upcomingEndDates: z.array(UpcomingEndDateSchema),
});

export type DashboardPeriodQuery = z.infer<typeof DashboardPeriodQuerySchema>;
export type DashboardKPIs = z.infer<typeof DashboardKPIsSchema>;
export type DashboardRhResponse = z.infer<typeof DashboardRhResponseSchema>;
