import { salContract } from "@hiqore/db";
import { and, desc, eq, ne, sql } from "drizzle-orm";
import type { ContractCreateInput, ContractUpdateInput } from "@hiqore/shared-types";
import { BaseRepository } from "./base.repository.js";

export class ContractRepository extends BaseRepository {
  async findByEmployeeId(employeeId: string, tenantId: string) {
    return this.withTenant(tenantId, async () =>
      this.db
        .select()
        .from(salContract)
        .where(and(eq(salContract.tenantId, tenantId), eq(salContract.employeeId, employeeId)))
        .orderBy(desc(salContract.startDate)),
    );
  }

  async findById(contractId: string, tenantId: string) {
    return this.withTenant(tenantId, async () => {
      const [row] = await this.db
        .select()
        .from(salContract)
        .where(and(eq(salContract.tenantId, tenantId), eq(salContract.contractId, contractId)))
        .limit(1);
      return row;
    });
  }

  async create(data: ContractCreateInput, tenantId: string, createdBy: string, ctrNumber: string) {
    return this.withTenant(tenantId, async () =>
      this.db
        .insert(salContract)
        .values({
          employeeId: data.employeeId,
          ctrNumber,
          companyId: data.companyId,
          establishmentId: data.establishmentId,
          ctrTypeId: data.ctrTypeId,
          ctrReasonId: data.ctrReasonId,
          startDate: data.startDate,
          expectedEndDate: data.expectedEndDate,
          seniorityDate: data.seniorityDate ?? data.startDate,
          trialPeriodEnd: data.trialPeriodEnd,
          workTimeTypeId: data.workTimeTypeId ?? "FULL",
          activityRate: data.activityRate ?? "100.00",
          weeklyHours: data.weeklyHours ?? "35.00",
          categoryId: data.categoryId,
          qualificationId: data.qualificationId,
          jobPositionId: data.jobPositionId,
          baseSalary: data.baseSalary,
          currencyId: data.currencyId ?? "EUR",
          paymentMethodId: data.paymentMethodId,
          iban: data.iban,
          bic: data.bic,
          workLocationId: data.workLocationId,
          remoteWorkFlag: data.remoteWorkFlag ?? false,
          remoteWorkDays: data.remoteWorkDays ?? 0,
          ctrStatus: data.ctrStatus ?? "ACT",
          wfStatus: data.ctrStatus === "ACT" ? "PENDING" : null,
          ctrJsonExt: data.ctrJsonExt ?? {},
          tenantId,
          createdBy,
          updatedBy: createdBy,
        })
        .returning(),
    );
  }

  async update(contractId: string, data: ContractUpdateInput, tenantId: string, updatedBy: string) {
    return this.withTenant(tenantId, async () =>
      this.db
        .update(salContract)
        .set({ ...data, updatedBy, updatedAt: new Date() })
        .where(and(eq(salContract.tenantId, tenantId), eq(salContract.contractId, contractId)))
        .returning(),
    );
  }

  async validateNoOverlap(
    employeeId: string,
    tenantId: string,
    startDate: string,
    endDate: string | null | undefined,
    excludeContractId?: string,
  ): Promise<boolean> {
    return this.withTenant(tenantId, async () => {
      const end = endDate ?? "9999-12-31";
      const conditions = [
        eq(salContract.tenantId, tenantId),
        eq(salContract.employeeId, employeeId),
        eq(salContract.ctrStatus, "ACT"),
        sql`${salContract.startDate} <= ${end}::date`,
        sql`coalesce(${salContract.expectedEndDate}::date, '9999-12-31'::date) >= ${startDate}::date`,
      ];
      if (excludeContractId) {
        conditions.push(ne(salContract.contractId, excludeContractId));
      }

      const [row] = await this.db
        .select({ contractId: salContract.contractId })
        .from(salContract)
        .where(and(...conditions))
        .limit(1);

      return !row;
    });
  }

  async findActiveForMonth(
    employeeId: string,
    tenantId: string,
    periodStart: string,
    periodEnd: string,
  ) {
    return this.withTenant(tenantId, async () => {
      const [row] = await this.db
        .select()
        .from(salContract)
        .where(
          and(
            eq(salContract.tenantId, tenantId),
            eq(salContract.employeeId, employeeId),
            eq(salContract.ctrStatus, "ACT"),
            sql`${salContract.startDate} <= ${periodEnd}::date`,
            sql`coalesce(${salContract.actualEndDate}::date, ${salContract.expectedEndDate}::date, '9999-12-31'::date) >= ${periodStart}::date`,
          ),
        )
        .orderBy(desc(salContract.startDate))
        .limit(1);
      return row;
    });
  }

  async nextCtrNumber(_tenantId: string): Promise<string> {
    const year = new Date().getFullYear();
    const suffix = crypto.randomUUID().slice(0, 8).toUpperCase();
    return `CTR-${year}-${suffix}`;
  }
}
