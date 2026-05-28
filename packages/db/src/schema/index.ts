export * from "./enums.js";
export * from "./tenants.js";
export * from "./users.js";
export * from "./sal-identity.js";
export * from "./sal-contract.js";
export * from "./sal-admin-situation.js";
export * from "./sal-situation-history.js";
export * from "./audit-log.js";
export * from "./workflow.js";
export * from "./reference.js";
export * from "./tenant-field-schema.js";
export * from "./payslip.js";
export * from "./payslip-rule.js";
export * from "./contribution-rate.js";

import { auditLog } from "./audit-log.js";
import { contributionRate } from "./contribution-rate.js";
import { payslip } from "./payslip.js";
import { payslipRule } from "./payslip-rule.js";
import { refTable, refValue } from "./reference.js";
import { salAdminSituation } from "./sal-admin-situation.js";
import { salContract } from "./sal-contract.js";
import { salIdentity } from "./sal-identity.js";
import { salSituationHistory } from "./sal-situation-history.js";
import { tenantFieldSchema } from "./tenant-field-schema.js";
import { tenants } from "./tenants.js";
import { users } from "./users.js";
import { workflowInstance, workflowStep } from "./workflow.js";

export const schema = {
  tenants,
  users,
  salIdentity,
  salContract,
  salAdminSituation,
  salSituationHistory,
  auditLog,
  workflowInstance,
  workflowStep,
  refTable,
  refValue,
  tenantFieldSchema,
  payslip,
  payslipRule,
  contributionRate,
};
