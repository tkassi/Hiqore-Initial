import { salAdminSituation, salSituationHistory } from "@hiqore/db";
import { and, desc, eq, lte, sql } from "drizzle-orm";
import type { SituationCreateInput } from "@hiqore/shared-types";
import { BaseRepository } from "./base.repository.js";

export interface SituationComputedFields {
  seniorityBonus: string;
  grossTotal: string;
  version: number;
}

export interface SituationHistoryContext {
  userId: string;
  userRole: string;
  ipAddress?: string;
  sessionId?: string;
}

function dayBefore(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

export class SituationRepository extends BaseRepository {
  async findByContractId(ctrId: string, tenantId: string) {
    return this.withTenant(tenantId, async () =>
      this.db
        .select()
        .from(salAdminSituation)
        .where(and(eq(salAdminSituation.tenantId, tenantId), eq(salAdminSituation.ctrId, ctrId)))
        .orderBy(desc(salAdminSituation.effectiveDate)),
    );
  }

  async findCurrentByContractId(ctrId: string, tenantId: string) {
    return this.withTenant(tenantId, async () => {
      const [row] = await this.db
        .select()
        .from(salAdminSituation)
        .where(
          and(
            eq(salAdminSituation.tenantId, tenantId),
            eq(salAdminSituation.ctrId, ctrId),
            eq(salAdminSituation.isCurrent, true),
          ),
        )
        .orderBy(desc(salAdminSituation.effectiveDate))
        .limit(1);
      return row;
    });
  }

  async findById(sitId: string, tenantId: string) {
    return this.withTenant(tenantId, async () => {
      const [row] = await this.db
        .select()
        .from(salAdminSituation)
        .where(
          and(eq(salAdminSituation.tenantId, tenantId), eq(salAdminSituation.sitId, sitId)),
        )
        .limit(1);
      return row;
    });
  }

  async findByDate(ctrId: string, date: string, tenantId: string) {
    return this.withTenant(tenantId, async () => {
      const [row] = await this.db
        .select()
        .from(salAdminSituation)
        .where(
          and(
            eq(salAdminSituation.tenantId, tenantId),
            eq(salAdminSituation.ctrId, ctrId),
            lte(salAdminSituation.effectiveDate, date),
            sql`(${salAdminSituation.endDate} IS NULL OR ${salAdminSituation.endDate} >= ${date}::date)`,
          ),
        )
        .orderBy(desc(salAdminSituation.effectiveDate))
        .limit(1);
      return row;
    });
  }

  async createWithSCD2(
    ctrId: string,
    employeeId: string,
    data: SituationCreateInput,
    computed: SituationComputedFields,
    tenantId: string,
    createdBy: string,
    historyCtx: SituationHistoryContext,
  ) {
    return this.withTransaction(tenantId, async () => {
      const [current] = await this.db
        .select()
        .from(salAdminSituation)
        .where(
          and(
            eq(salAdminSituation.tenantId, tenantId),
            eq(salAdminSituation.ctrId, ctrId),
            eq(salAdminSituation.isCurrent, true),
          ),
        )
        .limit(1);

      if (current) {
        const endDate = dayBefore(data.effectiveDate);
        await this.db
          .update(salAdminSituation)
          .set({ isCurrent: false, endDate, updatedBy: createdBy, updatedAt: new Date() })
          .where(eq(salAdminSituation.sitId, current.sitId));
      }

      const [created] = await this.db
        .insert(salAdminSituation)
        .values({
          ctrId,
          employeeId,
          effectiveDate: data.effectiveDate,
          endDate: null,
          version: computed.version,
          jobPositionId: data.jobPositionId,
          departmentId: data.departmentId,
          serviceId: data.serviceId,
          teamId: data.teamId,
          managerEmployeeId: data.managerEmployeeId,
          workLocationId: data.workLocationId,
          baseSalary: data.baseSalary,
          seniorityBonus: computed.seniorityBonus,
          grossTotal: computed.grossTotal,
          workTimeTypeId: data.workTimeTypeId ?? "FULL",
          activityRate: data.activityRate ?? "100.00",
          weeklyHours: data.weeklyHours ?? "35.00",
          reasonId: data.reasonId,
          statusId: data.statusId ?? "ACTIVE",
          comments: data.comments,
          sitJsonExt: data.sitJsonExt ?? {},
          isCurrent: true,
          wfStatus: "APPROVED",
          tenantId,
          createdBy,
          updatedBy: createdBy,
        })
        .returning();

      if (created) {
        await this.db.insert(salSituationHistory).values({
          sitId: created.sitId,
          ctrId,
          employeeId,
          operation: "INSERT",
          effectiveDate: data.effectiveDate,
          afterJson: created as unknown as Record<string, unknown>,
          diffJson: null,
          userId: historyCtx.userId,
          userRole: historyCtx.userRole,
          ipAddress: historyCtx.ipAddress,
          sessionId: historyCtx.sessionId,
          tenantId,
        });
      }

      return created;
    });
  }

  async updateCurrent(
    ctrId: string,
    employeeId: string,
    data: Partial<SituationCreateInput>,
    computed: SituationComputedFields,
    tenantId: string,
    updatedBy: string,
    historyCtx: SituationHistoryContext,
  ) {
    if (!data.effectiveDate) {
      throw Object.assign(new Error("effectiveDate is required for situation update"), {
        statusCode: 400,
      });
    }
    return this.createWithSCD2(
      ctrId,
      employeeId,
      data as SituationCreateInput,
      computed,
      tenantId,
      updatedBy,
      historyCtx,
    );
  }
}
