import { date, index, integer, numeric, pgTable, text, uuid, varchar } from "drizzle-orm/pg-core";
import { auditColumns } from "./audit-columns.js";
import { tenants } from "./tenants.js";

export const contributionRate = pgTable(
  "contribution_rate",
  {
    contribId: uuid("contrib_id").primaryKey().defaultRandom(),
    countryCode: varchar("country_code", { length: 10 }).notNull(),
    year: integer("year").notNull(),
    label: varchar("label", { length: 100 }).notNull(),
    labelKey: varchar("label_key", { length: 100 }).notNull(),
    type: varchar("type", { length: 20 }).notNull(),
    rate: numeric("rate", { precision: 7, scale: 4 }).notNull(),
    ceiling: numeric("ceiling", { precision: 12, scale: 2 }),
    baseRef: varchar("base_ref", { length: 50 }).notNull(),
    legalRef: text("legal_ref"),
    effectiveDate: date("effective_date").notNull(),
    endDate: date("end_date"),
    tenantId: varchar("tenant_id", { length: 36 })
      .notNull()
      .references(() => tenants.id),
    ...auditColumns,
  },
  (table) => [
    index("contribution_rate_country_year_idx").on(table.countryCode, table.year),
    index("contribution_rate_tenant_id_idx").on(table.tenantId),
  ],
);
