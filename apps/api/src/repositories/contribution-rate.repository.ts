import { contributionRate } from "@hiqore/db";
import { and, asc, eq } from "drizzle-orm";
import type { ContributionRateCreateInput } from "@hiqore/shared-types";
import { BaseRepository } from "./base.repository.js";

export class ContributionRateRepository extends BaseRepository {
  async findByCountryYear(countryCode: string, year: number, tenantId: string) {
    return this.withTenant(tenantId, async () =>
      this.db
        .select()
        .from(contributionRate)
        .where(
          and(
            eq(contributionRate.tenantId, tenantId),
            eq(contributionRate.countryCode, countryCode),
            eq(contributionRate.year, year),
          ),
        )
        .orderBy(asc(contributionRate.label)),
    );
  }

  async create(data: ContributionRateCreateInput, tenantId: string, createdBy: string) {
    return this.withTenant(tenantId, async () => {
      const [row] = await this.db
        .insert(contributionRate)
        .values({
          countryCode: data.countryCode,
          year: data.year,
          label: data.label,
          labelKey: data.labelKey,
          type: data.type,
          rate: data.rate,
          ceiling: data.ceiling ?? null,
          baseRef: data.baseRef,
          legalRef: data.legalRef ?? null,
          effectiveDate: data.effectiveDate,
          endDate: data.endDate ?? null,
          tenantId,
          createdBy,
          updatedBy: createdBy,
        })
        .returning();
      return row;
    });
  }
}
