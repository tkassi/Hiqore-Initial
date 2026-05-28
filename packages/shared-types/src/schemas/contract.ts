import { z } from "zod";

const moneyString = z.string().regex(/^\d+(\.\d{1,2})?$/);

const contractFields = {
  employeeId: z.string().uuid(),
  ctrNumber: z.string().min(1).max(50).optional(),
  companyId: z.string().max(36).optional(),
  establishmentId: z.string().max(36).optional(),
  ctrTypeId: z.enum(["CDI", "CDD", "ALTERNANCE", "STAGE"]),
  ctrReasonId: z.string().max(50).optional(),
  startDate: z.string().date(),
  expectedEndDate: z.string().date().optional(),
  seniorityDate: z.string().date().optional(),
  trialPeriodEnd: z.string().date().optional(),
  workTimeTypeId: z.enum(["FULL", "PART"]).default("FULL"),
  activityRate: moneyString.optional(),
  weeklyHours: moneyString.optional(),
  categoryId: z.enum(["Cadre", "Non-cadre", "TAM"]).optional(),
  qualificationId: z.string().max(50).optional(),
  jobPositionId: z.string().max(50).optional(),
  baseSalary: moneyString.optional(),
  currencyId: z.string().max(10).optional(),
  paymentMethodId: z.string().max(50).optional(),
  iban: z.string().max(34).optional(),
  bic: z.string().max(11).optional(),
  workLocationId: z.string().max(50).optional(),
  remoteWorkFlag: z.boolean().optional(),
  remoteWorkDays: z.number().int().min(0).optional(),
  ctrStatus: z.enum(["ACT", "SUS", "TERM", "ARCH"]).default("ACT"),
  ctrJsonExt: z.record(z.unknown()).optional(),
};

export const ContractCreateSchema = z.object(contractFields);

export const ContractUpdateSchema = z.object({
  ...contractFields,
  employeeId: z.string().uuid().optional(),
}).partial();

export const ContractResponseSchema = z.object({
  contractId: z.string().uuid(),
  ...contractFields,
  iban: z.string().nullable(),
  tenantId: z.string(),
  wfStatus: z.string().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type ContractCreateInput = z.infer<typeof ContractCreateSchema>;
export type ContractUpdateInput = z.infer<typeof ContractUpdateSchema>;
