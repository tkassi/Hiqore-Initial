import type { ContractCreateInput, ContractUpdateInput } from "@hiqore/shared-types";
import type { ContractRepository } from "../repositories/contract.repository.js";
import type { TenantRepository } from "../repositories/tenant.repository.js";
import type { UserRole } from "../types/fastify.js";
import { canViewFullIban, maskIban } from "../utils/masking.js";
import type { AuditContext } from "./audit-trail.service.js";
import { AuditTrailService } from "./audit-trail.service.js";
import type { CustomFieldsService } from "./custom-fields.service.js";
import type { WorkflowService } from "./workflow.service.js";
import type { DashboardService } from "./dashboard.service.js";

type ContractRow = NonNullable<Awaited<ReturnType<ContractRepository["findById"]>>>;

export class ContractService {
  constructor(
    private readonly contractRepo: ContractRepository,
    private readonly tenantRepo: TenantRepository,
    private readonly workflowService: WorkflowService,
    private readonly customFieldsService: CustomFieldsService,
    private readonly auditTrail: AuditTrailService,
    private readonly dashboardService: DashboardService,
  ) {}

  maskContract(contract: ContractRow, role: UserRole) {
    if (canViewFullIban(role)) return contract;
    return { ...contract, iban: maskIban(contract.iban) };
  }

  maskContracts(contracts: ContractRow[], role: UserRole) {
    return contracts.map((c) => this.maskContract(c, role));
  }

  async listByEmployee(employeeId: string, tenantId: string, role: UserRole) {
    const contracts = await this.contractRepo.findByEmployeeId(employeeId, tenantId);
    return this.maskContracts(contracts, role);
  }

  async getById(contractId: string, tenantId: string, role: UserRole) {
    const contract = await this.contractRepo.findById(contractId, tenantId);
    if (!contract) {
      throw Object.assign(new Error("Contract not found"), { statusCode: 404 });
    }
    return this.maskContract(contract, role);
  }

  async create(data: ContractCreateInput, tenantId: string, audit: AuditContext) {
    await this.validateSmic(data.baseSalary, tenantId);
    const ctrJsonExt = await this.customFieldsService.validateCustomFields(
      tenantId,
      "CONTRACT",
      data.ctrJsonExt,
    );

    const noOverlap = await this.contractRepo.validateNoOverlap(
      data.employeeId,
      tenantId,
      data.startDate,
      data.expectedEndDate,
    );
    if (!noOverlap) {
      throw Object.assign(new Error("Active contract date overlap"), { statusCode: 409 });
    }

    const ctrNumber = data.ctrNumber ?? (await this.contractRepo.nextCtrNumber(tenantId));
    const [created] = await this.contractRepo.create(
      { ...data, ctrJsonExt },
      tenantId,
      audit.userId,
      ctrNumber,
    );
    if (!created) {
      throw Object.assign(new Error("Failed to create contract"), { statusCode: 500 });
    }

    await this.auditTrail.recordInsert(
      audit,
      "sal_contract",
      created.contractId,
      AuditTrailService.serializeRow(created as unknown as Record<string, unknown>),
    );

    if (created.ctrStatus === "ACT") {
      await this.workflowService.createInstance(
        "WF_CONTRAT_VALID",
        "CONTRACT",
        created.contractId,
        tenantId,
        audit.userId,
      );
      const refreshed = await this.contractRepo.findById(created.contractId, tenantId);
      if (refreshed) {
        // Invalidate dashboard cache when contract is created
        await this.dashboardService.invalidateDashboardCache(tenantId);
        return this.maskContract(refreshed, audit.userRole);
      }
    }

    // Invalidate dashboard cache when contract is created
    await this.dashboardService.invalidateDashboardCache(tenantId);
    return this.maskContract(created, audit.userRole);
  }

  async update(
    contractId: string,
    data: ContractUpdateInput,
    tenantId: string,
    audit: AuditContext,
  ) {
    const before = await this.contractRepo.findById(contractId, tenantId);
    if (!before) {
      throw Object.assign(new Error("Contract not found"), { statusCode: 404 });
    }

    if (data.baseSalary) {
      await this.validateSmic(data.baseSalary, tenantId);
    }

    if (data.ctrJsonExt) {
      data.ctrJsonExt = await this.customFieldsService.validateCustomFields(
        tenantId,
        "CONTRACT",
        data.ctrJsonExt,
      );
    }

    if (data.startDate || data.expectedEndDate) {
      const startDate = data.startDate ?? before.startDate;
      const endDate = data.expectedEndDate ?? before.expectedEndDate ?? undefined;
      const noOverlap = await this.contractRepo.validateNoOverlap(
        before.employeeId,
        tenantId,
        startDate,
        endDate,
        contractId,
      );
      if (!noOverlap) {
        throw Object.assign(new Error("Active contract date overlap"), { statusCode: 409 });
      }
    }

    const [updated] = await this.contractRepo.update(contractId, data, tenantId, audit.userId);
    if (!updated) {
      throw Object.assign(new Error("Contract not found"), { statusCode: 404 });
    }

    await this.auditTrail.recordUpdate(
      audit,
      "sal_contract",
      contractId,
      AuditTrailService.serializeRow(before as unknown as Record<string, unknown>),
      AuditTrailService.serializeRow(updated as unknown as Record<string, unknown>),
    );

    // Invalidate dashboard cache when contract is updated
    await this.dashboardService.invalidateDashboardCache(tenantId);

    return this.maskContract(updated, audit.userRole);
  }

  private async validateSmic(baseSalary: string | undefined, tenantId: string) {
    if (!baseSalary) return;
    const tenant = await this.tenantRepo.findById(tenantId);
    if (!tenant) return;
    const salary = parseFloat(baseSalary);
    const smic = parseFloat(tenant.smicAmount);
    if (!Number.isNaN(salary) && !Number.isNaN(smic) && salary < smic) {
      throw Object.assign(
        new Error(`Base salary must be >= SMIC (${tenant.smicAmount})`),
        { statusCode: 400 },
      );
    }
  }
}
