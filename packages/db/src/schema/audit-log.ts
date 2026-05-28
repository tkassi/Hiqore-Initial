import {
  bigserial,
  index,
  jsonb,
  pgTable,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";

export const auditLog = pgTable(
  "audit_log",
  {
    logId: bigserial("log_id", { mode: "number" }).primaryKey(),
    tableName: varchar("table_name", { length: 100 }).notNull(),
    recordId: varchar("record_id", { length: 100 }).notNull(),
    action: varchar("action", { length: 20 }).notNull(),
    beforeJson: jsonb("before_json").$type<Record<string, unknown>>(),
    afterJson: jsonb("after_json").$type<Record<string, unknown>>(),
    diffJson: jsonb("diff_json").$type<Record<string, unknown>>(),
    userId: uuid("user_id"),
    userRole: varchar("user_role", { length: 50 }),
    ipAddress: varchar("ip_address", { length: 45 }),
    sessionId: varchar("session_id", { length: 64 }),
    tenantId: varchar("tenant_id", { length: 36 })
      .notNull()
      .references(() => tenants.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    hashChain: varchar("hash_chain", { length: 64 }).notNull(),
  },
  (table) => [
    index("audit_log_tenant_id_idx").on(table.tenantId),
    index("audit_log_created_at_idx").on(table.createdAt),
    index("audit_log_table_record_idx").on(table.tableName, table.recordId),
  ],
);
