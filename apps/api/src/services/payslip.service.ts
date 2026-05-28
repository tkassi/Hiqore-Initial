import type {
  ContributionRateCreateInput,
  PayslipCreateInput,
  PayslipListQuery,
  PayslipSimulateInput,
  PayslipUpdateInput,
} from "@hiqore/shared-types";
import type { ContractRepository } from "../repositories/contract.repository.js";
import type { ContributionRateRepository } from "../repositories/contribution-rate.repository.js";
import type { PayslipRepository } from "../repositories/payslip.repository.js";
import type { PayslipRuleRepository } from "../repositories/payslip-rule.repository.js";
import type { SituationRepository } from "../repositories/situation.repository.js";
import type { TenantRepository } from "../repositories/tenant.repository.js";
import {
  calculatePayslip,
  lastDayOfMonth,
  periodString,
  type PayslipRuleInput,
} from "./payslip-engine.service.js";
import type { AuditContext } from "./audit-trail.service.js";
import { AuditTrailService } from "./audit-trail.service.js";

function toMoney(n: number): string {
  return n.toFixed(2);
}

function periodBounds(month: number, year: number) {
  const periodStart = `${year}-${String(month).padStart(2, "0")}-01`;
  const periodEnd = lastDayOfMonth(month, year);
  return { periodStart, periodEnd, period: periodString(month, year) };
}

export class PayslipService {
  constructor(
    private readonly payslipRepo: PayslipRepository,
    private readonly ruleRepo: PayslipRuleRepository,
    private readonly contribRepo: ContributionRateRepository,
    private readonly contractRepo: ContractRepository,
    private readonly situationRepo: SituationRepository,
    private readonly tenantRepo: TenantRepository,
    private readonly auditTrail: AuditTrailService,
  ) {}

  async list(tenantId: string, query: PayslipListQuery) {
    const { items, total } = await this.payslipRepo.findMany(tenantId, query);
    return {
      items: items.map((r) => this.serialize(r)),
      meta: { page: query.page, pageSize: query.pageSize, total },
    };
  }

  async getById(payslipId: string, tenantId: string) {
    const row = await this.payslipRepo.findById(payslipId, tenantId);
    if (!row) throw Object.assign(new Error("Payslip not found"), { statusCode: 404 });
    return this.serialize(row);
  }

  async getEmployeeHistory(employeeId: string, tenantId: string) {
    const rows = await this.payslipRepo.findHistoryByEmployee(employeeId, tenantId, 12);
    return rows.map((r) => this.serialize(r));
  }

  async simulate(input: PayslipSimulateInput, tenantId: string) {
    const calc = await this.runCalculation(input, tenantId);
    return {
      ...calc,
      baseSalary: calc.baseSalary,
      activityRate: calc.activityRate,
      contractId: calc.contractId,
      situationId: calc.situationId,
      grossSalary: calc.result.grossSalary,
      totalDeductions: calc.result.totalDeductions,
      totalEmployer: calc.result.totalEmployer,
      taxableNet: calc.result.taxableNet,
      taxWithheld: calc.result.taxWithheld,
      netPay: calc.result.netPay,
      lines: calc.result.lines,
      calculationLog: calc.result.calculationLog,
    };
  }

  async generate(
    input: PayslipCreateInput,
    tenantId: string,
    audit: AuditContext,
  ) {
    const { period } = periodBounds(input.month, input.year);
    const existing = await this.payslipRepo.findByEmployeePeriod(
      input.employeeId,
      period,
      tenantId,
    );
    if (existing) {
      throw Object.assign(new Error("Payslip already exists for this period"), {
        statusCode: 409,
      });
    }

    const calc = await this.runCalculation(input, tenantId);
    const payload = this.calcToInsert(calc);

    const created = await this.payslipRepo.create(payload, tenantId, audit.userId);
    if (!created) {
      throw Object.assign(new Error("Failed to create payslip"), { statusCode: 500 });
    }

    await this.auditTrail.recordInsert(audit, "payslip", created.payslipId, {
      ...AuditTrailService.serializeRow(created as unknown as Record<string, unknown>),
      payrollAction: "PAYSLIP_GENERATE",
    });

    return this.serialize(created);
  }

  async update(
    payslipId: string,
    data: PayslipUpdateInput,
    tenantId: string,
    audit: AuditContext,
  ) {
    const before = await this.payslipRepo.findById(payslipId, tenantId);
    if (!before) throw Object.assign(new Error("Payslip not found"), { statusCode: 404 });
    if (before.status !== "DRAFT") {
      throw Object.assign(new Error("Only DRAFT payslips can be modified"), { statusCode: 409 });
    }

    const updated = await this.payslipRepo.update(payslipId, data, tenantId, audit.userId);
    if (!updated) throw Object.assign(new Error("Update failed"), { statusCode: 500 });

    await this.auditTrail.recordUpdate(
      audit,
      "payslip",
      payslipId,
      AuditTrailService.serializeRow(before as unknown as Record<string, unknown>),
      {
        ...AuditTrailService.serializeRow(updated as unknown as Record<string, unknown>),
        payrollAction: "PAYSLIP_UPDATE",
      },
    );

    return this.serialize(updated);
  }

  async regenerate(payslipId: string, tenantId: string, audit: AuditContext) {
    const row = await this.payslipRepo.findById(payslipId, tenantId);
    if (!row) throw Object.assign(new Error("Payslip not found"), { statusCode: 404 });
    if (row.status !== "DRAFT") {
      throw Object.assign(new Error("Only DRAFT payslips can be regenerated"), { statusCode: 409 });
    }

    const calc = await this.runCalculation(
      {
        employeeId: row.employeeId,
        month: row.month,
        year: row.year,
        contractId: row.contractId,
      },
      tenantId,
    );
    const payload = this.calcToInsert(calc);
    const updated = await this.payslipRepo.replaceCalculation(
      payslipId,
      payload,
      tenantId,
      audit.userId,
    );
    if (!updated) throw Object.assign(new Error("Regeneration failed"), { statusCode: 500 });

    await this.auditTrail.recordUpdate(
      audit,
      "payslip",
      payslipId,
      AuditTrailService.serializeRow(row as unknown as Record<string, unknown>),
      {
        ...AuditTrailService.serializeRow(updated as unknown as Record<string, unknown>),
        payrollAction: "PAYSLIP_REGENERATE",
      },
    );

    return this.serialize(updated);
  }

  async validate(payslipId: string, tenantId: string, audit: AuditContext) {
    return this.transition(payslipId, "VALIDATED", tenantId, audit, "PAYSLIP_VALIDATE", {
      validatedAt: new Date(),
      validatedBy: audit.userId,
    });
  }

  async send(payslipId: string, tenantId: string, audit: AuditContext) {
    const row = await this.payslipRepo.findById(payslipId, tenantId);
    if (!row) throw Object.assign(new Error("Payslip not found"), { statusCode: 404 });
    if (row.status !== "VALIDATED") {
      throw Object.assign(new Error("Payslip must be VALIDATED before sending"), {
        statusCode: 409,
      });
    }
    return this.transition(payslipId, "SENT", tenantId, audit, "PAYSLIP_SEND", {
      sentAt: new Date(),
    });
  }

  async markPaid(payslipId: string, tenantId: string, audit: AuditContext) {
    const row = await this.payslipRepo.findById(payslipId, tenantId);
    if (!row) throw Object.assign(new Error("Payslip not found"), { statusCode: 404 });
    if (row.status !== "SENT" && row.status !== "VALIDATED") {
      throw Object.assign(new Error("Payslip must be SENT or VALIDATED before payment"), {
        statusCode: 409,
      });
    }
    return this.transition(payslipId, "PAID", tenantId, audit, "PAYSLIP_PAY", {
      paidAt: new Date(),
    });
  }

  async remove(payslipId: string, tenantId: string, audit: AuditContext) {
    const before = await this.payslipRepo.findById(payslipId, tenantId);
    if (!before) throw Object.assign(new Error("Payslip not found"), { statusCode: 404 });
    if (before.status !== "DRAFT") {
      throw Object.assign(new Error("Only DRAFT payslips can be deleted"), { statusCode: 409 });
    }

    const deleted = await this.payslipRepo.delete(payslipId, tenantId);
    if (!deleted) throw Object.assign(new Error("Delete failed"), { statusCode: 500 });

    await this.auditTrail.recordDelete(audit, "payslip", payslipId, {
      ...AuditTrailService.serializeRow(before as unknown as Record<string, unknown>),
      payrollAction: "PAYSLIP_DELETE",
    });
  }

  async listRules(countryCode: string, tenantId: string) {
    return this.ruleRepo.findActiveByCountry(countryCode, tenantId);
  }

  async replaceRules(
    countryCode: string,
    rules: import("@hiqore/shared-types").PayslipRule[],
    tenantId: string,
    audit: AuditContext,
  ) {
    const result = await this.ruleRepo.replaceForCountry(
      countryCode,
      rules,
      tenantId,
      audit.userId,
    );
    await this.auditTrail.recordInsert(audit, "payslip_rule", countryCode, {
      countryCode,
      count: result.length,
      payrollAction: "PAYSLIP_RULES_REPLACE",
    });
    return result;
  }

  async listContributions(countryCode: string, year: number, tenantId: string) {
    return this.contribRepo.findByCountryYear(countryCode, year, tenantId);
  }

  async addContribution(
    data: ContributionRateCreateInput,
    tenantId: string,
    audit: AuditContext,
  ) {
    const created = await this.contribRepo.create(data, tenantId, audit.userId);
    if (!created) throw Object.assign(new Error("Failed to create contribution rate"), { statusCode: 500 });
    await this.auditTrail.recordInsert(audit, "contribution_rate", created.contribId, {
      ...AuditTrailService.serializeRow(created as unknown as Record<string, unknown>),
      payrollAction: "CONTRIBUTION_RATE_CREATE",
    });
    return created;
  }

  private async transition(
    payslipId: string,
    status: string,
    tenantId: string,
    audit: AuditContext,
    payrollAction: string,
    extra: Record<string, unknown> = {},
  ) {
    const before = await this.payslipRepo.findById(payslipId, tenantId);
    if (!before) throw Object.assign(new Error("Payslip not found"), { statusCode: 404 });

    const updated = await this.payslipRepo.updateStatus(
      payslipId,
      status,
      tenantId,
      audit.userId,
      extra,
    );
    if (!updated) throw Object.assign(new Error("Status transition failed"), { statusCode: 500 });

    await this.auditTrail.recordUpdate(
      audit,
      "payslip",
      payslipId,
      AuditTrailService.serializeRow(before as unknown as Record<string, unknown>),
      {
        ...AuditTrailService.serializeRow(updated as unknown as Record<string, unknown>),
        payrollAction,
      },
    );

    return this.serialize(updated);
  }

  private async runCalculation(
    input: PayslipCreateInput | PayslipSimulateInput,
    tenantId: string,
  ) {
    const { periodStart, periodEnd } = periodBounds(input.month, input.year);

    const contract =
      input.contractId
        ? await this.contractRepo.findById(input.contractId, tenantId)
        : await this.contractRepo.findActiveForMonth(
            input.employeeId,
            tenantId,
            periodStart,
            periodEnd,
          );

    if (!contract || contract.ctrStatus !== "ACT") {
      throw Object.assign(
        new Error("No active contract for the requested period"),
        { statusCode: 422 },
      );
    }

    const situation = input.situationId
      ? await this.situationRepo.findById(input.situationId, tenantId)
      : await this.situationRepo.findByDate(contract.contractId, periodEnd, tenantId);

    const tenant = await this.tenantRepo.findById(tenantId);
    const config = (tenant?.configJsonb ?? {}) as Record<string, unknown>;
    const ssCeiling =
      typeof config.ssCeiling === "number" ? config.ssCeiling : 3864;

    const baseSalary = parseFloat(
      situation?.baseSalary ?? contract.baseSalary ?? "0",
    );
    const activityRate = parseFloat(
      situation?.activityRate ?? contract.activityRate ?? "100",
    );
    const seniorityDate = contract.seniorityDate ?? contract.startDate;
    const referenceDate = new Date(`${periodEnd}T12:00:00Z`);

    const rulesRows = await this.ruleRepo.findActiveByCountry(
      tenant?.countryCode ?? "FR",
      tenantId,
    );
    const rules: PayslipRuleInput[] = rulesRows.map((r) => ({
      ruleId: r.ruleId,
      name: r.name,
      nameKey: r.nameKey,
      type: r.type,
      condition: r.condition,
      formula: r.formula,
      isEmployer: r.isEmployer,
      priority: r.priority,
    }));

    const result = calculatePayslip({
      baseSalary,
      activityRate,
      seniorityDate,
      referenceDate,
      rules,
      overrides: "overrides" in input ? input.overrides : undefined,
      smicAmount: tenant ? parseFloat(tenant.smicAmount) : undefined,
      ssCeiling,
    });

    return {
      result,
      contractId: contract.contractId,
      situationId: situation?.sitId ?? null,
      employeeId: contract.employeeId,
      month: input.month,
      year: input.year,
      baseSalary,
      activityRate,
    };
  }

  private calcToInsert(calc: Awaited<ReturnType<typeof this.runCalculation>>) {
    const { result } = calc;
    return {
      employeeId: calc.employeeId,
      contractId: calc.contractId,
      month: calc.month,
      year: calc.year,
      period: periodString(calc.month, calc.year),
      baseSalary: toMoney(calc.baseSalary),
      activityRate: toMoney(calc.activityRate),
      grossSalary: toMoney(result.grossSalary),
      taxableNet: toMoney(result.taxableNet),
      netPay: toMoney(result.netPay),
      totalDeductions: toMoney(result.totalDeductions),
      totalEmployer: toMoney(result.totalEmployer),
      taxWithheld: toMoney(result.taxWithheld),
      lines: result.lines,
      calculationLog: { steps: result.calculationLog },
    };
  }

  private serialize(row: Record<string, unknown> & {
    payslipId: string;
    employeeId: string;
    contractId: string;
    month: number;
    year: number;
    period: string;
    status: string;
    baseSalary: string;
    activityRate: string;
    grossSalary: string;
    taxableNet: string | null;
    netPay: string | null;
    totalDeductions: string | null;
    totalEmployer: string | null;
    taxWithheld: string | null;
    lines: unknown;
    calculationLog: unknown;
    generatedAt: Date;
    validatedAt: Date | null;
    validatedBy: string | null;
    sentAt: Date | null;
    paidAt: Date | null;
    tenantId: string;
    createdAt: Date;
    createdBy: string | null;
    updatedAt: Date;
    updatedBy: string | null;
  }) {
    return {
      payslipId: row.payslipId,
      employeeId: row.employeeId,
      contractId: row.contractId,
      month: row.month,
      year: row.year,
      period: row.period,
      status: row.status,
      baseSalary: row.baseSalary,
      activityRate: row.activityRate,
      grossSalary: row.grossSalary,
      taxableNet: row.taxableNet,
      netPay: row.netPay,
      totalDeductions: row.totalDeductions,
      totalEmployer: row.totalEmployer,
      taxWithheld: row.taxWithheld,
      lines: row.lines,
      calculationLog: row.calculationLog,
      generatedAt: row.generatedAt.toISOString(),
      validatedAt: row.validatedAt?.toISOString() ?? null,
      validatedBy: row.validatedBy,
      sentAt: row.sentAt?.toISOString() ?? null,
      paidAt: row.paidAt?.toISOString() ?? null,
      tenantId: row.tenantId,
      createdAt: row.createdAt.toISOString(),
      createdBy: row.createdBy,
      updatedAt: row.updatedAt.toISOString(),
      updatedBy: row.updatedBy,
    };
  }
}
