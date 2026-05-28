import { pgEnum } from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", [
  "ADMIN",
  "PAIE_ADMIN",
  "RH_GESTIONNAIRE",
  "RH_MANAGER",
  "DRH",
  "MANAGER",
  "EMPLOYEE",
]);

export const employeeStatusEnum = pgEnum("employee_status", [
  "ACTIVE",
  "SUSPENDED",
  "LEFT",
]);

export const contractTypeEnum = pgEnum("contract_type", [
  "CDI",
  "CDD",
  "ALTERNANCE",
  "STAGE",
]);

export const workTimeTypeEnum = pgEnum("work_time_type", ["FULL", "PART"]);

export const categoryEnum = pgEnum("employee_category", [
  "Cadre",
  "Non-cadre",
  "TAM",
]);

export const contractStatusEnum = pgEnum("contract_status", [
  "ACT",
  "SUS",
  "TERM",
  "ARCH",
]);

export const situationStatusEnum = pgEnum("situation_status", [
  "ACTIVE",
  "LEAVE",
  "SICK",
  "MATERNITY",
  "SUSPENDED",
]);

export const historyOperationEnum = pgEnum("history_operation", [
  "INSERT",
  "UPDATE",
  "DELETE",
]);

export const workflowInstanceStatusEnum = pgEnum("workflow_instance_status", [
  "PENDING",
  "COMPLETED",
  "REJECTED",
]);

export const workflowActionEnum = pgEnum("workflow_action", [
  "APPROVE",
  "REJECT",
  "SUBMIT",
  "SIGN",
  "ASK_INFO",
]);

export const tenantFieldEntityEnum = pgEnum("tenant_field_entity", [
  "CONTRACT",
  "SITUATION",
]);

export const tenantFieldTypeEnum = pgEnum("tenant_field_type", [
  "TEXT",
  "NUMBER",
  "DATE",
  "SELECT",
  "BOOLEAN",
]);
