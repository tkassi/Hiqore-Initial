import { z } from "zod";

export const TenantFieldEntityQuerySchema = z.object({
  entity: z.enum(["CONTRACT", "SITUATION"]),
});

export const TenantFieldSchema = z.object({
  fieldId: z.string().uuid(),
  tenantId: z.string(),
  entity: z.enum(["CONTRACT", "SITUATION"]),
  fieldName: z.string(),
  fieldType: z.enum(["TEXT", "NUMBER", "DATE", "SELECT", "BOOLEAN"]),
  validationRules: z.record(z.unknown()),
  refTableId: z.string().nullable(),
  fieldOrder: z.number().int().nullable(),
  active: z.boolean(),
});

export const CustomFieldsValidationSchema = z.record(z.unknown());

export type TenantFieldEntityQuery = z.infer<typeof TenantFieldEntityQuerySchema>;
export type TenantField = z.infer<typeof TenantFieldSchema>;
