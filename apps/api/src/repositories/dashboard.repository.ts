import { refValue, salAdminSituation, salContract, salIdentity } from "@hiqore/db";
import { and, count, desc, eq, gte, lte, sql } from "drizzle-orm";
import { BaseRepository } from "./base.repository.js";

export interface PeriodRange {
  period: string;
  startDate: string;
  endDate: string;
}

export function parsePeriod(period: string): PeriodRange {
  const [year, month] = period.split("-").map(Number);
  const start = new Date(Date.UTC(year!, month! - 1, 1));
  const end = new Date(Date.UTC(year!, month!, 0));
  return {
    period,
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
  };
}

export class DashboardRepository extends BaseRepository {
  async getKPIs(tenantId: string, range: PeriodRange) {
    return this.withTenant(tenantId, async () => {
      const [activeResult, hiresResult, exitsResult, startActiveResult] = await Promise.all([
        this.db
          .select({ total: count() })
          .from(salIdentity)
          .where(and(eq(salIdentity.tenantId, tenantId), eq(salIdentity.status, "ACTIVE"))),
        this.db
          .select({ total: count() })
          .from(salContract)
          .where(
            and(
              eq(salContract.tenantId, tenantId),
              gte(salContract.startDate, range.startDate),
              lte(salContract.startDate, range.endDate),
            ),
          ),
        this.db
          .select({ total: count() })
          .from(salIdentity)
          .where(
            and(
              eq(salIdentity.tenantId, tenantId),
              eq(salIdentity.status, "LEFT"),
              gte(salIdentity.updatedAt, new Date(`${range.startDate}T00:00:00Z`)),
              lte(salIdentity.updatedAt, new Date(`${range.endDate}T23:59:59Z`)),
            ),
          ),
        this.db
          .select({ total: count() })
          .from(salIdentity)
          .where(
            and(
              eq(salIdentity.tenantId, tenantId),
              sql`(${salIdentity.status} = 'ACTIVE' OR (${salIdentity.status} = 'LEFT' AND ${salIdentity.updatedAt} >= ${range.startDate}::timestamp))`,
            ),
          ),
      ]);

      const totalActive = activeResult[0]?.total ?? 0;
      const hiresInPeriod = hiresResult[0]?.total ?? 0;
      const exitsInPeriod = exitsResult[0]?.total ?? 0;
      const startActive = startActiveResult[0]?.total ?? totalActive;
      const turnoverRate =
        startActive > 0 ? Math.round((exitsInPeriod / startActive) * 10000) / 100 : 0;

      return {
        totalActive,
        hiresInPeriod,
        exitsInPeriod,
        turnoverRate,
        period: range.period,
      };
    });
  }

  async getEffectifByDepartment(tenantId: string) {
    return this.withTenant(tenantId, async () =>
      this.db
        .select({
          departmentId: salAdminSituation.departmentId,
          departmentLabel: refValue.refLabelKey,
          total: count(),
        })
        .from(salAdminSituation)
        .leftJoin(
          refValue,
          and(
            eq(refValue.refTableId, "REF_DEPARTMENT"),
            eq(refValue.refCode, salAdminSituation.departmentId),
          ),
        )
        .where(
          and(eq(salAdminSituation.tenantId, tenantId), eq(salAdminSituation.isCurrent, true)),
        )
        .groupBy(salAdminSituation.departmentId, refValue.refLabelKey),
    );
  }

  async getEffectifByContractType(tenantId: string) {
    return this.withTenant(tenantId, async () =>
      this.db
        .select({
          ctrTypeId: salContract.ctrTypeId,
          total: count(),
        })
        .from(salContract)
        .where(and(eq(salContract.tenantId, tenantId), eq(salContract.ctrStatus, "ACT")))
        .groupBy(salContract.ctrTypeId),
    );
  }

  async getRecentHires(tenantId: string, limit = 5) {
    return this.withTenant(tenantId, async () =>
      this.db
        .select({
          contractId: salContract.contractId,
          employeeId: salContract.employeeId,
          firstName: salIdentity.firstName,
          usageLastName: salIdentity.usageLastName,
          startDate: salContract.startDate,
          ctrTypeId: salContract.ctrTypeId,
        })
        .from(salContract)
        .innerJoin(salIdentity, eq(salContract.employeeId, salIdentity.employeeId))
        .where(eq(salContract.tenantId, tenantId))
        .orderBy(desc(salContract.startDate))
        .limit(limit),
    );
  }

  async getUpcomingEndDates(tenantId: string, days = 30) {
    return this.withTenant(tenantId, async () => {
      const today = new Date().toISOString().slice(0, 10);
      const future = new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
      return this.db
        .select({
          contractId: salContract.contractId,
          employeeId: salContract.employeeId,
          firstName: salIdentity.firstName,
          usageLastName: salIdentity.usageLastName,
          expectedEndDate: salContract.expectedEndDate,
          ctrTypeId: salContract.ctrTypeId,
        })
        .from(salContract)
        .innerJoin(salIdentity, eq(salContract.employeeId, salIdentity.employeeId))
        .where(
          and(
            eq(salContract.tenantId, tenantId),
            eq(salContract.ctrTypeId, "CDD"),
            eq(salContract.ctrStatus, "ACT"),
            gte(salContract.expectedEndDate, today),
            lte(salContract.expectedEndDate, future),
          ),
        )
        .orderBy(salContract.expectedEndDate)
        .limit(20);
    });
  }
}
