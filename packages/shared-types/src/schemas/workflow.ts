import { z } from "zod";

export const WorkflowStepActorSchema = z.union([
  z.object({ type: z.literal("role"), role: z.string() }),
  z.object({ type: z.literal("manager") }),
  z.object({ type: z.literal("signataire") }),
]);

export const WorkflowStepConditionSchema = z.object({
  field: z.string(),
  op: z.enum([">=", "<=", ">", "<", "=="]),
  value: z.union([z.number(), z.string(), z.boolean()]),
});

export const WorkflowStepConfigSchema = z.object({
  label: z.string(),
  actor: WorkflowStepActorSchema,
  actions: z.array(z.enum(["SUBMIT", "APPROVE", "REJECT", "ASK_INFO", "SIGN"])),
  delayHours: z.number().optional(),
  escalateTo: z.string().optional(),
  condition: WorkflowStepConditionSchema.optional(),
});

export const WorkflowConfigSchema = z.object({
  code: z.string(),
  steps: z.record(WorkflowStepConfigSchema),
  transitions: z.record(z.string()),
});

export const WorkflowActionBodySchema = z.object({
  instanceId: z.string().uuid(),
  stepId: z.string().uuid(),
  action: z.enum(["APPROVE", "REJECT", "SUBMIT", "SIGN", "ASK_INFO"]),
  comment: z.string().max(1000).optional(),
});

export type WorkflowConfig = z.infer<typeof WorkflowConfigSchema>;
export type WorkflowActionBody = z.infer<typeof WorkflowActionBodySchema>;
