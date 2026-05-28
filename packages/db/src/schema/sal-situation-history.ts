import {
  bigserial,
  date,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { historyOperationEnum } from "./enums.js";
import { salAdminSituation } from "./sal-admin-situation.js";
import { salContract } from "./sal-contract.js";
import { salIdentity } from "./sal-identity.js";
import { tenants } from "./tenants.js";

export const salSituationHistory = pgTable(
  "sal_situation_history",
  {
    histId: bigserial("hist_id", { mode: "number" }).primaryKey(),
    sitId: uuid("sit_id").references(() => salAdminSituation.sitId),
    ctrId: uuid("ctr_id").references(() => salContract.contractId),
    employeeId: uuid("employee_id").references(() => salIdentity.employeeId),
    operation: historyOperationEnum("operation").notNull(),
    effectiveDate: date("effective_date"),
    beforeJson: jsonb("before_json").$type<Record<string, unknown>>(),
    afterJson: jsonb("after_json").$type<Record<string, unknown>>(),
    diffJson: jsonb("diff_json").$type<Record<string, unknown>>(),
    wfStep: varchar("wf_step", { length: 50 }),
    userId: uuid("user_id"),
    userRole: varchar("user_role", { length: 50 }),
    ipAddress: varchar("ip_address", { length: 45 }),
    sessionId: varchar("session_id", { length: 64 }),
    comment: text("comment"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    tenantId: varchar("tenant_id", { length: 36 })
      .notNull()
      .references(() => tenants.id),
  },
  (table) => [
    index("sal_situation_history_tenant_id_idx").on(table.tenantId),
    index("sal_situation_history_sit_id_idx").on(table.sitId),
    index("sal_situation_history_created_at_idx").on(table.createdAt),
  ],
);
