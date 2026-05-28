import {
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { auditColumns } from "./audit-columns.js";
import { salContract } from "./sal-contract.js";
import { salIdentity } from "./sal-identity.js";
import { tenants } from "./tenants.js";

export type PayslipLineJson = {
  id: string;
  code: string;
  labelKey: string;
  type: "GAIN" | "DEDUCTION" | "CONTRIBUTION_SAL" | "CONTRIBUTION_PAT" | "TAX" | "BASE";
  base?: number;
  rate?: number;
  amount: number;
  order: number;
};

export const payslip = pgTable(
  "payslip",
  {
    payslipId: uuid("payslip_id").primaryKey().defaultRandom(),
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => salIdentity.employeeId),
    contractId: uuid("contract_id")
      .notNull()
      .references(() => salContract.contractId),
    month: integer("month").notNull(),
    year: integer("year").notNull(),
    period: varchar("period", { length: 7 }).notNull(),
    status: varchar("status", { length: 20 }).notNull().default("DRAFT"),
    baseSalary: numeric("base_salary", { precision: 12, scale: 2 }).notNull(),
    activityRate: numeric("activity_rate", { precision: 5, scale: 2 }).notNull(),
    grossSalary: numeric("gross_salary", { precision: 12, scale: 2 }).notNull(),
    taxableNet: numeric("taxable_net", { precision: 12, scale: 2 }),
    netPay: numeric("net_pay", { precision: 12, scale: 2 }),
    totalDeductions: numeric("total_deductions", { precision: 12, scale: 2 }),
    totalEmployer: numeric("total_employer", { precision: 12, scale: 2 }),
    taxWithheld: numeric("tax_withheld", { precision: 12, scale: 2 }),
    lines: jsonb("lines").$type<PayslipLineJson[]>().notNull().default([]),
    calculationLog: jsonb("calculation_log").$type<Record<string, unknown>>(),
    generatedAt: timestamp("generated_at", { withTimezone: true }).notNull().defaultNow(),
    validatedAt: timestamp("validated_at", { withTimezone: true }),
    validatedBy: varchar("validated_by", { length: 50 }),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    tenantId: varchar("tenant_id", { length: 36 })
      .notNull()
      .references(() => tenants.id),
    ...auditColumns,
  },
  (table) => [
    index("payslip_employee_period_idx").on(table.employeeId, table.period),
    index("payslip_tenant_status_idx").on(table.tenantId, table.status),
    index("payslip_tenant_period_idx").on(table.tenantId, table.period),
  ],
);
