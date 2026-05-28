import {
  boolean,
  date,
  index,
  integer,
  pgTable,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { auditColumns } from "./audit-columns.js";
import { employeeStatusEnum } from "./enums.js";
import { tenants } from "./tenants.js";

export const salIdentity = pgTable(
  "sal_identity",
  {
    employeeId: uuid("employee_id").primaryKey().defaultRandom(),
    employeeNumber: varchar("employee_number", { length: 50 }).notNull().unique(),
    socialSecurityNr: varchar("social_security_nr", { length: 20 }),
    birthLastName: varchar("birth_last_name", { length: 100 }),
    usageLastName: varchar("usage_last_name", { length: 100 }).notNull(),
    firstName: varchar("first_name", { length: 100 }).notNull(),
    gender: varchar("gender", { length: 10 }),
    birthDate: date("birth_date"),
    birthPlace: varchar("birth_place", { length: 150 }),
    nationalityId: varchar("nationality_id", { length: 50 }),
    maritalStatus: varchar("marital_status", { length: 30 }),
    nbChildren: integer("nb_children").default(0),
    addrStreet: varchar("addr_street", { length: 255 }),
    addrZipCode: varchar("addr_zip_code", { length: 20 }),
    addrCity: varchar("addr_city", { length: 100 }),
    addrCountryId: varchar("addr_country_id", { length: 50 }),
    phoneWork: varchar("phone_work", { length: 30 }),
    phonePersonal: varchar("phone_personal", { length: 30 }),
    emailWork: varchar("email_work", { length: 255 }).unique(),
    emailPersonal: varchar("email_personal", { length: 255 }),
    photoUrl: varchar("photo_url", { length: 500 }),
    disabilityFlag: boolean("disability_flag").default(false),
    disabilityDate: date("disability_date"),
    preferredLangId: varchar("preferred_lang_id", { length: 10 }).default("fr"),
    status: employeeStatusEnum("status").notNull().default("ACTIVE"),
    tenantId: varchar("tenant_id", { length: 36 })
      .notNull()
      .references(() => tenants.id),
    ...auditColumns,
  },
  (table) => [
    index("sal_identity_tenant_id_idx").on(table.tenantId),
    index("sal_identity_employee_number_idx").on(table.employeeNumber),
    index("sal_identity_email_work_idx").on(table.emailWork),
  ],
);
