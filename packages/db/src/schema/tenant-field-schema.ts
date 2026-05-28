import { boolean, index, integer, jsonb, pgTable, uuid, varchar } from "drizzle-orm/pg-core";
import { tenantFieldEntityEnum, tenantFieldTypeEnum } from "./enums.js";
import { refTable } from "./reference.js";
import { tenants } from "./tenants.js";

export const tenantFieldSchema = pgTable(
  "tenant_field_schema",
  {
    fieldId: uuid("field_id").primaryKey().defaultRandom(),
    tenantId: varchar("tenant_id", { length: 36 })
      .notNull()
      .references(() => tenants.id),
    entity: tenantFieldEntityEnum("entity").notNull(),
    fieldName: varchar("field_name", { length: 100 }).notNull(),
    fieldType: tenantFieldTypeEnum("field_type").notNull(),
    validationRules: jsonb("validation_rules").$type<Record<string, unknown>>().default({}),
    refTableId: varchar("ref_table_id", { length: 50 }).references(() => refTable.refTableId),
    fieldOrder: integer("field_order").default(0),
    active: boolean("active").notNull().default(true),
  },
  (table) => [
    index("tenant_field_schema_tenant_id_idx").on(table.tenantId),
    index("tenant_field_schema_entity_idx").on(table.tenantId, table.entity),
  ],
);
