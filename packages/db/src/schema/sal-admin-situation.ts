import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { approvalColumns, auditColumns } from "./audit-columns.js";
import { situationStatusEnum, workTimeTypeEnum } from "./enums.js";
import { salContract } from "./sal-contract.js";
import { salIdentity } from "./sal-identity.js";
import { tenants } from "./tenants.js";

export const salAdminSituation = pgTable(
  "sal_admin_situation",
  {
    sitId: uuid("sit_id").primaryKey().defaultRandom(),
    ctrId: uuid("ctr_id")
      .notNull()
      .references(() => salContract.contractId),
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => salIdentity.employeeId),
    effectiveDate: date("effective_date").notNull(),
    endDate: date("end_date"),
    version: integer("version").notNull().default(1),
    jobPositionId: varchar("job_position_id", { length: 50 }),
    departmentId: varchar("department_id", { length: 50 }),
    serviceId: varchar("service_id", { length: 50 }),
    teamId: varchar("team_id", { length: 50 }),
    managerEmployeeId: uuid("manager_employee_id"),
    workLocationId: varchar("work_location_id", { length: 50 }),
    coeff: numeric("coeff", { precision: 8, scale: 2 }),
    stepLevel: varchar("step_level", { length: 20 }),
    gradeLevel: varchar("grade_level", { length: 20 }),
    baseSalary: numeric("base_salary", { precision: 12, scale: 2 }),
    seniorityBonus: numeric("seniority_bonus", { precision: 12, scale: 2 }),
    grossTotal: numeric("gross_total", { precision: 12, scale: 2 }),
    workTimeTypeId: workTimeTypeEnum("work_time_type_id").default("FULL"),
    activityRate: numeric("activity_rate", { precision: 5, scale: 2 }),
    weeklyHours: numeric("weekly_hours", { precision: 5, scale: 2 }),
    scheduleId: varchar("schedule_id", { length: 50 }),
    reasonId: varchar("reason_id", { length: 50 }),
    statusId: situationStatusEnum("status_id").notNull().default("ACTIVE"),
    comments: text("comments"),
    sitJsonExt: jsonb("sit_json_ext").$type<Record<string, unknown>>().default({}),
    wfStatus: varchar("wf_status", { length: 30 }),
    isCurrent: boolean("is_current").notNull().default(true),
    tenantId: varchar("tenant_id", { length: 36 })
      .notNull()
      .references(() => tenants.id),
    ...auditColumns,
    ...approvalColumns,
  },
  (table) => [
    index("sal_admin_situation_tenant_id_idx").on(table.tenantId),
    index("sal_admin_situation_ctr_id_idx").on(table.ctrId),
    index("sal_admin_situation_employee_id_idx").on(table.employeeId),
    index("sal_admin_situation_is_current_idx").on(table.isCurrent),
  ],
);
