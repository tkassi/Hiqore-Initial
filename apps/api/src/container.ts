import type { Database } from "@hiqore/db";
import type postgres from "postgres";
import type { JwtKeys } from "./config/auth.js";
import type { Env } from "./config/env.js";
import { AuthController } from "./controllers/auth.controller.js";
import { DashboardController } from "./controllers/dashboard.controller.js";
import { MetaController } from "./controllers/meta.controller.js";
import { ReferenceController } from "./controllers/reference.controller.js";
import { PaieController } from "./controllers/paie.controller.js";
import { RhController } from "./controllers/rh.controller.js";
import { WorkflowController } from "./controllers/workflow.controller.js";
import { AuditRepository } from "./repositories/audit.repository.js";
import { AuthRepository } from "./repositories/auth.repository.js";
import { ContributionRateRepository } from "./repositories/contribution-rate.repository.js";
import { ContractRepository } from "./repositories/contract.repository.js";
import { PayslipRepository } from "./repositories/payslip.repository.js";
import { PayslipRuleRepository } from "./repositories/payslip-rule.repository.js";
import { DashboardRepository } from "./repositories/dashboard.repository.js";
import { EmployeeRepository } from "./repositories/employee.repository.js";
import { ReferenceRepository } from "./repositories/reference.repository.js";
import { SituationRepository } from "./repositories/situation.repository.js";
import { TenantFieldRepository } from "./repositories/tenant-field.repository.js";
import { TenantRepository } from "./repositories/tenant.repository.js";
import { WorkflowRepository } from "./repositories/workflow.repository.js";
import { AuditTrailService } from "./services/audit-trail.service.js";
import { AuthService } from "./services/auth.service.js";
import { ContractService } from "./services/contract.service.js";
import { CustomFieldsService } from "./services/custom-fields.service.js";
import { DashboardService } from "./services/dashboard.service.js";
import { EmployeeService } from "./services/employee.service.js";
import { PayslipService } from "./services/payslip.service.js";
import { SituationService } from "./services/situation.service.js";
import { WorkflowService } from "./services/workflow.service.js";

export interface AppContainer {
  authController: AuthController;
  paieController: PaieController;
  rhController: RhController;
  workflowController: WorkflowController;
  dashboardController: DashboardController;
  metaController: MetaController;
  referenceController: ReferenceController;
  workflowService: WorkflowService;
}

export function createContainer(
  db: Database,
  pgClient: ReturnType<typeof postgres>,
  keys: JwtKeys,
  env: Env,
): AppContainer {
  const authRepo = new AuthRepository(db, pgClient);
  const auditRepo = new AuditRepository(db, pgClient);
  const employeeRepo = new EmployeeRepository(db, pgClient);
  const contractRepo = new ContractRepository(db, pgClient);
  const situationRepo = new SituationRepository(db, pgClient);
  const workflowRepo = new WorkflowRepository(db, pgClient);
  const dashboardRepo = new DashboardRepository(db, pgClient);
  const referenceRepo = new ReferenceRepository(db, pgClient);
  const tenantRepo = new TenantRepository(db, pgClient);
  const tenantFieldRepo = new TenantFieldRepository(db, pgClient);
  const payslipRepo = new PayslipRepository(db, pgClient);
  const payslipRuleRepo = new PayslipRuleRepository(db, pgClient);
  const contributionRateRepo = new ContributionRateRepository(db, pgClient);

  const auditTrail = new AuditTrailService(auditRepo);
  const authService = new AuthService(authRepo, auditRepo, keys, env);
  const dashboardService = new DashboardService(dashboardRepo, env);
  const employeeService = new EmployeeService(employeeRepo, auditTrail, dashboardService);
  const workflowService = new WorkflowService(workflowRepo, env);
  const customFieldsService = new CustomFieldsService(tenantFieldRepo);
  const contractService = new ContractService(
    contractRepo,
    tenantRepo,
    workflowService,
    customFieldsService,
    auditTrail,
    dashboardService,
  );
  const situationService = new SituationService(
    situationRepo,
    contractRepo,
    customFieldsService,
    auditTrail,
    dashboardService,
  );
  const payslipService = new PayslipService(
    payslipRepo,
    payslipRuleRepo,
    contributionRateRepo,
    contractRepo,
    situationRepo,
    tenantRepo,
    auditTrail,
  );

  return {
    authController: new AuthController(authService),
    paieController: new PaieController(payslipService),
    rhController: new RhController(employeeService, contractService, situationService),
    workflowController: new WorkflowController(workflowService),
    dashboardController: new DashboardController(dashboardService),
    metaController: new MetaController(tenantFieldRepo),
    referenceController: new ReferenceController(referenceRepo),
    workflowService,
  };
}
