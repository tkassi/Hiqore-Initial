import { z } from "zod";

const moneyString = z.string().regex(/^\d+(\.\d{1,2})?$/);

export const SituationCreateSchema = z.object({
  effectiveDate: z.string().date(),
  jobPositionId: z.string().max(50).optional(),
  departmentId: z.string().max(50).optional(),
  serviceId: z.string().max(50).optional(),
  teamId: z.string().max(50).optional(),
  managerEmployeeId: z.string().uuid().optional(),
  workLocationId: z.string().max(50).optional(),
  baseSalary: moneyString.optional(),
  workTimeTypeId: z.enum(["FULL", "PART"]).optional(),
  activityRate: moneyString.optional(),
  weeklyHours: moneyString.optional(),
  reasonId: z.string().max(50).optional(),
  statusId: z
    .enum(["ACTIVE", "LEAVE", "SICK", "MATERNITY", "SUSPENDED"])
    .default("ACTIVE"),
  comments: z.string().max(2000).optional(),
  sitJsonExt: z.record(z.unknown()).optional(),
});

export const SituationUpdateSchema = SituationCreateSchema.partial();

export const SituationResponseSchema = z.object({
  sitId: z.string().uuid(),
  ctrId: z.string().uuid(),
  employeeId: z.string().uuid(),
  effectiveDate: z.string(),
  endDate: z.string().nullable(),
  version: z.number().int(),
  jobPositionId: z.string().nullable(),
  departmentId: z.string().nullable(),
  baseSalary: z.string().nullable(),
  seniorityBonus: z.string().nullable(),
  grossTotal: z.string().nullable(),
  statusId: z.string(),
  isCurrent: z.boolean(),
  wfStatus: z.string().nullable(),
  tenantId: z.string(),
});

export type SituationCreateInput = z.infer<typeof SituationCreateSchema>;
export type SituationUpdateInput = z.infer<typeof SituationUpdateSchema>;
