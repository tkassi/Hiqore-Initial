import { boolean, index, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { userRoleEnum } from "./enums.js";
import { tenants } from "./tenants.js";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  firstName: varchar("first_name", { length: 100 }).notNull(),
  lastName: varchar("last_name", { length: 100 }).notNull(),
  role: userRoleEnum("role").notNull(),
  tenantId: varchar("tenant_id", { length: 36 })
    .notNull()
    .references(() => tenants.id),
  employeeId: uuid("employee_id"),
  mfaSecret: varchar("mfa_secret", { length: 64 }),
  refreshTokenHash: varchar("refresh_token_hash", { length: 255 }),
  lastLogin: timestamp("last_login", { withTimezone: true }),
  isActive: boolean("is_active").notNull().default(true),
}, (table) => [
  index("users_tenant_id_idx").on(table.tenantId),
]);
