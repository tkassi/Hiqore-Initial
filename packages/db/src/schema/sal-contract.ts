import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { auditColumns } from "./audit-columns.js";
import {
  categoryEnum,
  contractStatusEnum,
  contractTypeEnum,
  workTimeTypeEnum,
} from "./enums.js";
import { salIdentity } from "./sal-identity.js";
import { tenants } from "./tenants.js";

export const salContract = pgTable(
  "sal_contract",
  {
    contractId: uuid("contract_id").primaryKey().defaultRandom(),
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => salIdentity.employeeId),
    ctrNumber: varchar("ctr_number", { length: 50 }).notNull().unique(),
    companyId: varchar("company_id", { length: 36 }),
    establishmentId: varchar("establishment_id", { length: 36 }),
    ctrTypeId: contractTypeEnum("ctr_type_id").notNull(),
    ctrReasonId: varchar("ctr_reason_id", { length: 50 }),
    startDate: date("start_date").notNull(),
    expectedEndDate: date("expected_end_date"),
    actualEndDate: date("actual_end_date"),
    seniorityDate: date("seniority_date"),
    trialPeriodEnd: date("trial_period_end"),
    workTimeTypeId: workTimeTypeEnum("work_time_type_id").notNull().default("FULL"),
    activityRate: numeric("activity_rate", { precision: 5, scale: 2 }).default("100.00"),
    weeklyHours: numeric("weekly_hours", { precision: 5, scale: 2 }).default("35.00"),
    categoryId: categoryEnum("category_id"),
    qualificationId: varchar("qualification_id", { length: 50 }),
    jobPositionId: varchar("job_position_id", { length: 50 }),
    coeff: numeric("coeff", { precision: 8, scale: 2 }),
    stepLevel: varchar("step_level", { length: 20 }),
    gradeLevel: varchar("grade_level", { length: 20 }),
    baseSalary: numeric("base_salary", { precision: 12, scale: 2 }),
    currencyId: varchar("currency_id", { length: 10 }).default("EUR"),
    paymentMethodId: varchar("payment_method_id", { length: 50 }),
    iban: varchar("iban", { length: 34 }),
    bic: varchar("bic", { length: 11 }),
    workLocationId: varchar("work_location_id", { length: 50 }),
    remoteWorkFlag: boolean("remote_work_flag").default(false),
    remoteWorkDays: integer("remote_work_days").default(0),
    ctrStatus: contractStatusEnum("ctr_status").notNull().default("ACT"),
    wfStatus: varchar("wf_status", { length: 30 }),
    ctrJsonExt: jsonb("ctr_json_ext").$type<Record<string, unknown>>().default({}),
    tenantId: varchar("tenant_id", { length: 36 })
      .notNull()
      .references(() => tenants.id),
    ...auditColumns,
  },
  (table) => [
    index("sal_contract_tenant_id_idx").on(table.tenantId),
    index("sal_contract_employee_id_idx").on(table.employeeId),
    index("sal_contract_ctr_number_idx").on(table.ctrNumber),
  ],
);
