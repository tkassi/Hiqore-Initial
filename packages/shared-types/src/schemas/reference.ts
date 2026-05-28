import { z } from "zod";

export const RefValueResponseSchema = z.object({
  refId: z.number(),
  refTableId: z.string(),
  refCode: z.string(),
  refLabelKey: z.string(),
  refLabelSkey: z.string().nullable(),
  refParentId: z.number().nullable(),
  refOrder: z.number().nullable(),
  refMetadata: z.record(z.unknown()).nullable(),
  refActive: z.boolean(),
});

export const RefTableParamSchema = z.object({
  tableId: z.string().min(1).max(50),
});

export type RefTableParam = z.infer<typeof RefTableParamSchema>;
