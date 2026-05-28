import { index, jsonb, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { workflowActionEnum, workflowInstanceStatusEnum } from "./enums.js";
import { tenants } from "./tenants.js";

export const workflowInstance = pgTable(
  "workflow_instance",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    wfCode: varchar("wf_code", { length: 50 }).notNull(),
    entityType: varchar("entity_type", { length: 50 }).notNull(),
    entityId: varchar("entity_id", { length: 100 }).notNull(),
    currentStep: varchar("current_step", { length: 50 }),
    status: workflowInstanceStatusEnum("status").notNull().default("PENDING"),
    configSnapshot: jsonb("config_snapshot")
      .$type<Record<string, unknown>>()
      .default({}),
    tenantId: varchar("tenant_id", { length: 36 })
      .notNull()
      .references(() => tenants.id),
    createdBy: varchar("created_by", { length: 36 }),
    updatedBy: varchar("updated_by", { length: 36 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("workflow_instance_tenant_id_idx").on(table.tenantId),
    index("workflow_instance_entity_idx").on(table.entityType, table.entityId),
  ],
);

export const workflowStep = pgTable(
  "workflow_step",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    instanceId: uuid("instance_id")
      .notNull()
      .references(() => workflowInstance.id),
    stepId: varchar("step_id", { length: 50 }).notNull(),
    stepLabel: varchar("step_label", { length: 255 }),
    actorId: uuid("actor_id"),
    actorRole: varchar("actor_role", { length: 50 }),
    action: workflowActionEnum("action"),
    comment: varchar("comment", { length: 1000 }),
    status: varchar("status", { length: 30 }).notNull().default("PENDING"),
    dueDate: timestamp("due_date", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    tenantId: varchar("tenant_id", { length: 36 })
      .notNull()
      .references(() => tenants.id),
  },
  (table) => [
    index("workflow_step_tenant_id_idx").on(table.tenantId),
    index("workflow_step_instance_id_idx").on(table.instanceId),
  ],
);
