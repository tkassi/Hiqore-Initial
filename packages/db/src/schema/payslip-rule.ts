import { boolean, index, integer, numeric, pgTable, text, uuid, varchar } from "drizzle-orm/pg-core";
import { auditColumns } from "./audit-columns.js";
import { tenants } from "./tenants.js";

export const payslipRule = pgTable(
  "payslip_rule",
  {
    ruleId: uuid("rule_id").primaryKey().defaultRandom(),
    countryCode: varchar("country_code", { length: 10 }).notNull(),
    name: varchar("name", { length: 100 }).notNull(),
    nameKey: varchar("name_key", { length: 100 }).notNull(),
    type: varchar("type", { length: 30 }).notNull(),
    condition: text("condition"),
    formula: text("formula").notNull(),
    baseRef: varchar("base_ref", { length: 50 }),
    rate: numeric("rate", { precision: 7, scale: 4 }),
    ceiling: numeric("ceiling", { precision: 12, scale: 2 }),
    floor: numeric("floor", { precision: 12, scale: 2 }),
    isEmployer: boolean("is_employer").notNull().default(false),
    priority: integer("priority").notNull().default(0),
    active: boolean("active").notNull().default(true),
    tenantId: varchar("tenant_id", { length: 36 })
      .notNull()
      .references(() => tenants.id),
    ...auditColumns,
  },
  (table) => [
    index("payslip_rule_country_active_priority_idx").on(
      table.countryCode,
      table.active,
      table.priority,
    ),
    index("payslip_rule_tenant_id_idx").on(table.tenantId),
  ],
);
