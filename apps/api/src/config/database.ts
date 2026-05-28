import { createDb, type Database } from "@hiqore/db";
import type postgres from "postgres";
import type { Env } from "./env.js";

let dbInstance: Database | null = null;
let pgClient: ReturnType<typeof postgres> | null = null;

export function getDb(env: Env): Database {
  if (!dbInstance) {
    const { db, client } = createDb(env.DATABASE_URL);
    dbInstance = db;
    pgClient = client;
    registerShutdown(client);
  }
  return dbInstance;
}

export function getPgClient(env: Env): ReturnType<typeof postgres> {
  getDb(env);
  if (!pgClient) {
    throw new Error("PostgreSQL client not initialized");
  }
  return pgClient;
}

function registerShutdown(client: ReturnType<typeof postgres>) {
  const shutdown = async () => {
    await client.end({ timeout: 5 });
  };
  process.once("beforeExit", () => {
    void shutdown();
  });
  process.once("SIGINT", () => {
    void shutdown().finally(() => process.exit(0));
  });
  process.once("SIGTERM", () => {
    void shutdown().finally(() => process.exit(0));
  });
}

export async function withTenantContext<T>(
  client: ReturnType<typeof postgres>,
  tenantId: string,
  fn: () => Promise<T>,
): Promise<T> {
  return client.begin(async () => {
    await client`SELECT set_config('app.tenant_id', ${tenantId}, true)`;
    return fn();
  }) as Promise<T>;
}
