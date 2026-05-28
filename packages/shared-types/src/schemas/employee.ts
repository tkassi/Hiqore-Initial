import { z } from "zod";

const employeeStatus = z.enum(["ACTIVE", "SUSPENDED", "LEFT"]);

export const EmployeeListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.string().default("createdAt:desc"),
  search: z.string().max(200).optional(),
  status: employeeStatus.optional(),
  departmentId: z.string().max(50).optional(),
  ctrTypeId: z.enum(["CDI", "CDD", "ALTERNANCE", "STAGE"]).optional(),
});

const employeeFields = {
  socialSecurityNr: z.string().max(20).optional(),
  birthLastName: z.string().max(100).optional(),
  usageLastName: z.string().min(1).max(100),
  firstName: z.string().min(1).max(100),
  gender: z.string().max(10).optional(),
  birthDate: z.string().date().optional(),
  birthPlace: z.string().max(150).optional(),
  nationalityId: z.string().max(50).optional(),
  maritalStatus: z.string().max(30).optional(),
  nbChildren: z.number().int().min(0).optional(),
  addrStreet: z.string().max(255).optional(),
  addrZipCode: z.string().max(20).optional(),
  addrCity: z.string().max(100).optional(),
  addrCountryId: z.string().max(50).optional(),
  phoneWork: z.string().max(30).optional(),
  phonePersonal: z.string().max(30).optional(),
  emailWork: z.string().email().optional(),
  emailPersonal: z.string().email().optional(),
  photoUrl: z.string().url().optional(),
  disabilityFlag: z.boolean().optional(),
  disabilityDate: z.string().date().optional(),
  preferredLangId: z.string().max(10).optional(),
  status: employeeStatus.optional(),
};

export const EmployeeCreateSchema = z.object(employeeFields);

export const EmployeeUpdateSchema = z.object(employeeFields).partial();

export const EmployeeResponseSchema = z.object({
  employeeId: z.string().uuid(),
  employeeNumber: z.string(),
  ...employeeFields,
  tenantId: z.string(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const EmployeeDetailResponseSchema = EmployeeResponseSchema.extend({
  contracts: z.array(z.record(z.unknown())),
  situations: z.array(z.record(z.unknown())),
  currentSituation: z.record(z.unknown()).nullable(),
});

export type EmployeeListQuery = z.infer<typeof EmployeeListQuerySchema>;
export type EmployeeCreateInput = z.infer<typeof EmployeeCreateSchema>;
export type EmployeeUpdateInput = z.infer<typeof EmployeeUpdateSchema>;
