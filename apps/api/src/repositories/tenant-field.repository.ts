import { tenantFieldSchema } from "@hiqore/db";
import { and, asc, eq } from "drizzle-orm";
import type { TenantFieldEntityQuery } from "@hiqore/shared-types";
import { BaseRepository } from "./base.repository.js";

export class TenantFieldRepository extends BaseRepository {
  async listByEntity(tenantId: string, entity: TenantFieldEntityQuery["entity"]) {
    return this.withTenant(tenantId, async () =>
      this.db
        .select()
        .from(tenantFieldSchema)
        .where(
          and(
            eq(tenantFieldSchema.tenantId, tenantId),
            eq(tenantFieldSchema.entity, entity),
            eq(tenantFieldSchema.active, true),
          ),
        )
        .orderBy(asc(tenantFieldSchema.fieldOrder)),
    );
  }
}
