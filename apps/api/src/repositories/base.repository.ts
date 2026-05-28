import type { Database } from "@hiqore/db";
import type postgres from "postgres";
import { setTenantContext } from "../lib/tenant-context.js";

export abstract class BaseRepository {
  constructor(
    protected readonly db: Database,
    protected readonly pgClient: ReturnType<typeof postgres>,
  ) {}

  protected async withTenant<T>(tenantId: string, fn: () => Promise<T>): Promise<T> {
    await setTenantContext(this.pgClient, tenantId);
    return fn();
  }

  protected async withTransaction<T>(tenantId: string, fn: () => Promise<T>): Promise<T> {
    await setTenantContext(this.pgClient, tenantId);
    return this.db.transaction(async () => fn());
  }
}
