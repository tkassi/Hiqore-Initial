import { z } from "zod";
import { WorkflowActionBodySchema } from "./workflow.js";

export const PaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z.string().optional(),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
  search: z.string().max(200).optional(),
});

export const ApiErrorSchema = z.object({
  code: z.string(),
  message: z.string(),
  details: z.unknown().optional(),
});

export const ApiMetaSchema = z.object({
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int(),
});

export function ApiResponseSchema<T extends z.ZodTypeAny>(dataSchema: T) {
  return z.object({
    success: z.boolean(),
    data: dataSchema.optional(),
    error: ApiErrorSchema.optional(),
    meta: ApiMetaSchema.optional(),
  });
}

export const WorkflowActionSchema = WorkflowActionBodySchema;

export const DashboardQuerySchema = z.object({
  from: z.string().date().optional(),
  to: z.string().date().optional(),
  departmentId: z.string().max(50).optional(),
});

export type PaginationQuery = z.infer<typeof PaginationQuerySchema>;
export type ApiError = z.infer<typeof ApiErrorSchema>;
export type ApiMeta = z.infer<typeof ApiMetaSchema>;
export type WorkflowActionInput = z.infer<typeof WorkflowActionBodySchema>;
export type DashboardQuery = z.infer<typeof DashboardQuerySchema>;
