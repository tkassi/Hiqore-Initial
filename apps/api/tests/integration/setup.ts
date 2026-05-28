import { authenticator } from "otplib";
import type { FastifyInstance } from "fastify";
import postgres from "postgres";
import { buildApp } from "../../src/app.js";
import { applyTestEnvOverrides } from "../helpers/jwt-keys.js";

export const MFA_TEST_SECRET = "JBSWY3DPEHPK3PXP";
export const TENANT_DEMO_1 = "tenant-demo-1";

let dbAvailable: boolean | null = null;

export async function isDatabaseAvailable(): Promise<boolean> {
  if (dbAvailable !== null) return dbAvailable;

  const url = process.env.DATABASE_URL ?? "postgresql://hiqore:hiqore@localhost:5432/hiqore";
  try {
    const client = postgres(url, { max: 1, connect_timeout: 3 });
    await client`SELECT 1`;
    await client.end({ timeout: 1 });
    dbAvailable = true;
  } catch {
    dbAvailable = false;
  }
  return dbAvailable;
}

export async function createTestApp(): Promise<FastifyInstance> {
  applyTestEnvOverrides();
  const { app } = await buildApp({ startWorkers: false, enableLogger: false });
  return app;
}

export async function closeTestApp(app: FastifyInstance | undefined): Promise<void> {
  if (app) await app.close();
}

export async function loginUser(
  app: FastifyInstance,
  email: string,
  password: string,
): Promise<{ accessToken: string; refreshToken: string }> {
  const res = await app.inject({
    method: "POST",
    url: "/api/auth/login",
    payload: { email, password },
  });

  const body = res.json();
  if (res.statusCode !== 200 || !body.success) {
    throw new Error(`Login failed for ${email}: ${JSON.stringify(body)}`);
  }

  if (body.data.requiresMfa) {
    throw new Error(`Expected no MFA for ${email}, got MFA challenge`);
  }

  return {
    accessToken: body.data.accessToken,
    refreshToken: body.data.refreshToken,
  };
}

export async function loginWithMfa(
  app: FastifyInstance,
  email: string,
  password: string,
  mfaSecret = MFA_TEST_SECRET,
): Promise<{ accessToken: string; refreshToken: string }> {
  const loginRes = await app.inject({
    method: "POST",
    url: "/api/auth/login",
    payload: { email, password },
  });
  const loginBody = loginRes.json();

  if (!loginBody.success || !loginBody.data.requiresMfa) {
    throw new Error(`Expected MFA for ${email}`);
  }

  const code = authenticator.generate(mfaSecret);
  const mfaRes = await app.inject({
    method: "POST",
    url: "/api/auth/mfa/verify",
    payload: { tempToken: loginBody.data.tempToken, code },
  });
  const mfaBody = mfaRes.json();

  if (mfaRes.statusCode !== 200 || !mfaBody.success) {
    throw new Error(`MFA verify failed: ${JSON.stringify(mfaBody)}`);
  }

  return {
    accessToken: mfaBody.data.accessToken,
    refreshToken: mfaBody.data.refreshToken,
  };
}

export function authHeaders(token: string): Record<string, string> {
  return { authorization: `Bearer ${token}` };
}

export async function workflowAction(
  app: FastifyInstance,
  token: string,
  payload: { instanceId: string; stepId: string; action: string; comment?: string },
) {
  return app.inject({
    method: "POST",
    url: "/api/workflows/action",
    headers: authHeaders(token),
    payload,
  });
}

export async function getPendingWorkflow(
  app: FastifyInstance,
  token: string,
  wfCode?: string,
) {
  const res = await app.inject({
    method: "GET",
    url: "/api/workflows/pending",
    headers: authHeaders(token),
  });
  const body = res.json();
  if (!body.success) return null;
  const items = body.data as Array<{ instance: { wfCode: string; id: string }; step: { id: string; stepId: string } }>;
  if (wfCode) {
    return items.find((item) => item.instance.wfCode === wfCode) ?? null;
  }
  return items[0] ?? null;
}

export async function seedSecondTenant(client: ReturnType<typeof postgres>): Promise<{
  tenantId: string;
  userEmail: string;
  password: string;
}> {
  const tenantId = "tenant-test-2";
  const email = "isolated@test.local";
  const password = "password123";

  const argon2 = await import("argon2");
  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });

  await client`DELETE FROM users WHERE email = ${email}`;

  await client`
    INSERT INTO tenants (id, name, country_code, currency_code, smic_amount)
    VALUES (${tenantId}, 'Tenant Isolé', 'FR', 'EUR', '1766.92')
    ON CONFLICT (id) DO NOTHING
  `;

  await client`
    INSERT INTO users (email, password_hash, first_name, last_name, role, tenant_id, is_active)
    VALUES (${email}, ${passwordHash}, 'Iso', 'Late', 'RH_GESTIONNAIRE', ${tenantId}, true)
  `;

  return { tenantId, userEmail: email, password };
}

export async function cleanupSecondTenant(client: ReturnType<typeof postgres>): Promise<void> {
  await client`DELETE FROM users WHERE email = 'isolated@test.local'`;
}
