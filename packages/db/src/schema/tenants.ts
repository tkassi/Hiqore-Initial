import { jsonb, numeric, pgTable, varchar } from "drizzle-orm/pg-core";

export const tenants = pgTable("tenants", {
  id: varchar("id", { length: 36 }).primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  countryCode: varchar("country_code", { length: 2 }).notNull(),
  currencyCode: varchar("currency_code", { length: 3 }).notNull(),
  smicAmount: numeric("smic_amount", { precision: 10, scale: 2 }).notNull(),
  configJsonb: jsonb("config_jsonb").$type<Record<string, unknown>>().default({}),
});
