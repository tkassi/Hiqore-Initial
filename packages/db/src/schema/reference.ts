import {
  bigint,
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  varchar,
} from "drizzle-orm/pg-core";

export const refTable = pgTable("ref_table", {
  refTableId: varchar("ref_table_id", { length: 50 }).primaryKey(),
  refLabelKey: varchar("ref_label_key", { length: 100 }).notNull(),
  module: varchar("module", { length: 50 }).notNull(),
  editable: boolean("editable").notNull().default(true),
  versioned: boolean("versioned").notNull().default(false),
  hierarchy: boolean("hierarchy").notNull().default(false),
  refConfig: jsonb("ref_config").$type<Record<string, unknown>>().default({}),
  refPermissions: jsonb("ref_permissions").$type<Record<string, unknown>>().default({}),
  refActive: boolean("ref_active").notNull().default(true),
});

export const refValue = pgTable(
  "ref_value",
  {
    refId: bigint("ref_id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    refTableId: varchar("ref_table_id", { length: 50 })
      .notNull()
      .references(() => refTable.refTableId),
    refCode: varchar("ref_code", { length: 50 }).notNull(),
    refLabelKey: varchar("ref_label_key", { length: 100 }).notNull(),
    refLabelSkey: varchar("ref_label_skey", { length: 100 }),
    refParentId: bigint("ref_parent_id", { mode: "number" }),
    refOrder: integer("ref_order").default(0),
    refDateDebut: date("ref_date_debut"),
    refDateFin: date("ref_date_fin"),
    refMetadata: jsonb("ref_metadata").$type<Record<string, unknown>>().default({}),
    refActive: boolean("ref_active").notNull().default(true),
  },
  (table) => [
    index("ref_value_ref_table_id_idx").on(table.refTableId),
    index("ref_value_ref_code_idx").on(table.refTableId, table.refCode),
  ],
);
