import type { SituationCreateInput, SituationUpdateInput } from "@hiqore/shared-types";
import type { ContractRepository } from "../repositories/contract.repository.js";
import type { SituationRepository } from "../repositories/situation.repository.js";
import { computeGrossTotal, computeSeniorityBonus } from "../utils/payroll.js";
import type { AuditContext } from "./audit-trail.service.js";
import { AuditTrailService } from "./audit-trail.service.js";
import type { CustomFieldsService } from "./custom-fields.service.js";
import type { DashboardService } from "./dashboard.service.js";

export class SituationService {
  constructor(
    private readonly situationRepo: SituationRepository,
    private readonly contractRepo: ContractRepository,
    private readonly customFieldsService: CustomFieldsService,
    private readonly auditTrail: AuditTrailService,
    private readonly dashboardService: DashboardService,
  ) {}

  async listByContract(ctrId: string, tenantId: string) {
    return this.situationRepo.findByContractId(ctrId, tenantId);
  }

  async getCurrent(ctrId: string, tenantId: string) {
    const current = await this.situationRepo.findCurrentByContractId(ctrId, tenantId);
    if (!current) {
      throw Object.assign(new Error("No current situation"), { statusCode: 404 });
    }
    return current;
  }

  async create(
    ctrId: string,
    data: SituationCreateInput,
    tenantId: string,
    audit: AuditContext,
    historyCtx: { userId: string; userRole: string; ipAddress?: string; sessionId?: string },
  ) {
    const contract = await this.contractRepo.findById(ctrId, tenantId);
    if (!contract) {
      throw Object.assign(new Error("Contract not found"), { statusCode: 404 });
    }

    const sitJsonExt = await this.customFieldsService.validateCustomFields(
      tenantId,
      "SITUATION",
      data.sitJsonExt,
    );
    const computed = this.computeAmounts(data.baseSalary, contract.seniorityDate ?? contract.startDate);
    const current = await this.situationRepo.findCurrentByContractId(ctrId, tenantId);
    const version = current ? current.version + 1 : 1;

    const created = await this.situationRepo.createWithSCD2(
      ctrId,
      contract.employeeId,
      { ...data, sitJsonExt },
      { ...computed, version },
      tenantId,
      audit.userId,
      historyCtx,
    );

    if (!created) {
      throw Object.assign(new Error("Failed to create situation"), { statusCode: 500 });
    }

    await this.auditTrail.recordInsert(
      audit,
      "sal_admin_situation",
      created.sitId,
      AuditTrailService.serializeRow(created as unknown as Record<string, unknown>),
    );

    // Invalidate dashboard cache when situation is created
    await this.dashboardService.invalidateDashboardCache(tenantId);

    return created;
  }

  async updateCurrent(
    ctrId: string,
    data: SituationUpdateInput,
    tenantId: string,
    audit: AuditContext,
    historyCtx: { userId: string; userRole: string; ipAddress?: string; sessionId?: string },
  ) {
    const contract = await this.contractRepo.findById(ctrId, tenantId);
    if (!contract) {
      throw Object.assign(new Error("Contract not found"), { statusCode: 404 });
    }

    const current = await this.situationRepo.findCurrentByContractId(ctrId, tenantId);
    const baseSalary = data.baseSalary ?? current?.baseSalary ?? contract.baseSalary ?? "0";
    const computed = this.computeAmounts(baseSalary, contract.seniorityDate ?? contract.startDate);
    const version = current ? current.version + 1 : 1;

    const effectiveDate = data.effectiveDate ?? new Date().toISOString().slice(0, 10);
    const sitJsonExt = data.sitJsonExt
      ? await this.customFieldsService.validateCustomFields(tenantId, "SITUATION", data.sitJsonExt)
      : (current?.sitJsonExt as Record<string, unknown> | undefined);
    const payload: SituationCreateInput = {
      effectiveDate,
      jobPositionId: data.jobPositionId ?? current?.jobPositionId ?? undefined,
      departmentId: data.departmentId ?? current?.departmentId ?? undefined,
      serviceId: data.serviceId ?? current?.serviceId ?? undefined,
      teamId: data.teamId ?? current?.teamId ?? undefined,
      managerEmployeeId: data.managerEmployeeId ?? current?.managerEmployeeId ?? undefined,
      workLocationId: data.workLocationId ?? current?.workLocationId ?? undefined,
      baseSalary,
      workTimeTypeId: data.workTimeTypeId ?? current?.workTimeTypeId ?? undefined,
      activityRate: data.activityRate ?? current?.activityRate ?? undefined,
      weeklyHours: data.weeklyHours ?? current?.weeklyHours ?? undefined,
      reasonId: data.reasonId ?? current?.reasonId ?? undefined,
      statusId: data.statusId ?? current?.statusId ?? "ACTIVE",
      comments: data.comments ?? current?.comments ?? undefined,
      sitJsonExt,
    };

    const created = await this.situationRepo.updateCurrent(
      ctrId,
      contract.employeeId,
      payload,
      { ...computed, version },
      tenantId,
      audit.userId,
      historyCtx,
    );

    if (!created) {
      throw Object.assign(new Error("Failed to update situation"), { statusCode: 500 });
    }

    if (current) {
      await this.auditTrail.recordUpdate(
        audit,
        "sal_admin_situation",
        created.sitId,
        AuditTrailService.serializeRow(current as unknown as Record<string, unknown>),
        AuditTrailService.serializeRow(created as unknown as Record<string, unknown>),
      );
    }

    // Invalidate dashboard cache when situation is updated
    await this.dashboardService.invalidateDashboardCache(tenantId);

    return created;
  }

  private computeAmounts(baseSalary: string | null | undefined, seniorityDate: string) {
    const salary = baseSalary ?? "0";
    const seniorityBonus = computeSeniorityBonus(salary, seniorityDate);
    const grossTotal = computeGrossTotal(salary, seniorityBonus);
    return { seniorityBonus, grossTotal };
  }
}
