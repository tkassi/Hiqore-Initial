import { tenants } from "@hiqore/db";
import { eq } from "drizzle-orm";
import { BaseRepository } from "./base.repository.js";

export class TenantRepository extends BaseRepository {
  async findById(tenantId: string) {
    return this.withTenant(tenantId, async () => {
      const [row] = await this.db
        .select()
        .from(tenants)
        .where(eq(tenants.id, tenantId))
        .limit(1);
      return row;
    });
  }
}
