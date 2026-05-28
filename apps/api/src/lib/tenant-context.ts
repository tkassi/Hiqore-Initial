import type postgres from "postgres";

export async function setTenantContext(
  client: ReturnType<typeof postgres>,
  tenantId: string,
): Promise<void> {
  await client`SELECT set_config('app.tenant_id', ${tenantId}, false)`;
}
