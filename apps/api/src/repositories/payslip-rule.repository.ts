import { payslipRule } from "@hiqore/db";
import { and, asc, eq } from "drizzle-orm";
import type { PayslipRule } from "@hiqore/shared-types";
import { BaseRepository } from "./base.repository.js";

export class PayslipRuleRepository extends BaseRepository {
  async findActiveByCountry(countryCode: string, tenantId: string) {
    return this.withTenant(tenantId, async () =>
      this.db
        .select()
        .from(payslipRule)
        .where(
          and(
            eq(payslipRule.tenantId, tenantId),
            eq(payslipRule.countryCode, countryCode),
            eq(payslipRule.active, true),
          ),
        )
        .orderBy(asc(payslipRule.priority)),
    );
  }

  async replaceForCountry(
    countryCode: string,
    rules: PayslipRule[],
    tenantId: string,
    userId: string,
  ) {
    return this.withTransaction(tenantId, async () => {
      await this.db
        .delete(payslipRule)
        .where(and(eq(payslipRule.tenantId, tenantId), eq(payslipRule.countryCode, countryCode)));

      if (rules.length === 0) return [];

      return this.db
        .insert(payslipRule)
        .values(
          rules.map((r) => ({
            countryCode,
            name: r.name,
            nameKey: r.nameKey,
            type: r.type,
            condition: r.condition ?? null,
            formula: r.formula,
            baseRef: r.baseRef ?? null,
            rate: r.rate ?? null,
            ceiling: r.ceiling ?? null,
            floor: r.floor ?? null,
            isEmployer: r.isEmployer ?? false,
            priority: r.priority,
            active: r.active ?? true,
            tenantId,
            createdBy: userId,
            updatedBy: userId,
          })),
        )
        .returning();
    });
  }
}
