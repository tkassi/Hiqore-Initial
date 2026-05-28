import { authenticator } from "otplib";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import {
  authHeaders,
  closeTestApp,
  createTestApp,
  getPendingWorkflow,
  isDatabaseAvailable,
  loginUser,
  loginWithMfa,
  MFA_TEST_SECRET,
  workflowAction,
} from "./setup.js";

const describeIntegration = (await isDatabaseAvailable()) ? describe : describe.skip;

describeIntegration("Critical path integration", () => {
  let app: FastifyInstance;
  let rhToken: string;
  let opsToken: string;
  let drhToken: string;
  let adminTokens: { accessToken: string; refreshToken: string };

  beforeAll(async () => {
    app = await createTestApp();
    rhToken = (await loginUser(app, "rh1@hiqore.com", "password123")).accessToken;
    opsToken = (await loginUser(app, "ops@hiqore.com", "password123")).accessToken;
    drhToken = (await loginWithMfa(app, "drh@hiqore.com", "password123")).accessToken;
  });

  afterAll(async () => {
    await closeTestApp(app);
  });

  it("POST /api/auth/login (admin) → MFA verify → tokens", async () => {
    const loginRes = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { email: "admin@hiqore.com", password: "password123" },
    });
    const loginBody = loginRes.json();

    expect(loginRes.statusCode).toBe(200);
    expect(loginBody.success).toBe(true);
    expect(loginBody.data.requiresMfa).toBe(true);

    const code = authenticator.generate(MFA_TEST_SECRET);
    const mfaRes = await app.inject({
      method: "POST",
      url: "/api/auth/mfa/verify",
      payload: { tempToken: loginBody.data.tempToken, code },
    });
    const mfaBody = mfaRes.json();

    expect(mfaRes.statusCode).toBe(200);
    expect(mfaBody.data.accessToken).toBeTruthy();
    expect(mfaBody.data.refreshToken).toBeTruthy();
    adminTokens = {
      accessToken: mfaBody.data.accessToken,
      refreshToken: mfaBody.data.refreshToken,
    };
  });

  it("GET /api/auth/me returns authenticated profile", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/api/auth/me",
      headers: authHeaders(adminTokens.accessToken),
    });
    const body = res.json();

    expect([200, 201]).toContain(res.statusCode);
    expect(body.data.email).toBe("admin@hiqore.com");
    expect(body.data.role).toBe("ADMIN");
  });

  it("POST /api/rh/salaries creates employee with matricule", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/rh/salaries",
      headers: authHeaders(rhToken),
      payload: {
        usageLastName: "Integration",
        firstName: "Test",
        emailWork: `integration.${Date.now()}@banque-demo.fr`,
        birthDate: "1992-03-10",
        status: "ACTIVE",
      },
    });
    const body = res.json();

    expect([200, 201]).toContain(res.statusCode);
    expect(body.data.employeeNumber).toMatch(/^EMP-\d{4}-\d{4}$/);
    expect(body.data.status).toBe("ACTIVE");
  });

  it("POST /api/rh/contracts/:id/situations applies SCD2 versioning", async () => {
    const listRes = await app.inject({
      method: "GET",
      url: "/api/rh/salaries?search=EMP001",
      headers: authHeaders(rhToken),
    });
    const employeeId = listRes.json().data[0]?.employeeId;
    expect(employeeId).toBeTruthy();

    const contractsRes = await app.inject({
      method: "GET",
      url: `/api/rh/salaries/${employeeId}/contracts`,
      headers: authHeaders(rhToken),
    });
    const contractId = contractsRes.json().data[0].contractId;

    const beforeRes = await app.inject({
      method: "GET",
      url: `/api/rh/contracts/${contractId}/situations`,
      headers: authHeaders(rhToken),
    });
    const beforeCount = beforeRes.json().data.length;

    const createRes = await app.inject({
      method: "POST",
      url: `/api/rh/contracts/${contractId}/situations`,
      headers: authHeaders(rhToken),
      payload: {
        effectiveDate: "2026-01-01",
        baseSalary: "4600.00",
        departmentId: "IT",
        statusId: "ACTIVE",
        reasonId: "AUG",
      },
    });
    expect([200, 201]).toContain(createRes.statusCode);

    const afterRes = await app.inject({
      method: "GET",
      url: `/api/rh/contracts/${contractId}/situations`,
      headers: authHeaders(rhToken),
    });
    const situations = afterRes.json().data;
    expect(situations.length).toBeGreaterThan(beforeCount);

    const currentRes = await app.inject({
      method: "GET",
      url: `/api/rh/contracts/${contractId}/situations/current`,
      headers: authHeaders(rhToken),
    });
    expect(currentRes.json().data.isCurrent).toBe(true);
    expect(currentRes.json().data.effectiveDate).toBe("2026-01-01");
  });

  it("POST /api/rh/contracts triggers WF_CONTRAT_VALID workflow", async () => {
    const employeeRes = await app.inject({
      method: "POST",
      url: "/api/rh/salaries",
      headers: authHeaders(rhToken),
      payload: {
        usageLastName: "Workflow",
        firstName: "Candidate",
        emailWork: `wf.${Date.now()}@banque-demo.fr`,
        birthDate: "1988-07-20",
        status: "ACTIVE",
      },
    });
    const employeeId = employeeRes.json().data.employeeId;

    const contractRes = await app.inject({
      method: "POST",
      url: "/api/rh/contracts",
      headers: authHeaders(rhToken),
      payload: {
        employeeId,
        ctrTypeId: "CDD",
        startDate: "2026-02-01",
        expectedEndDate: "2026-08-01",
        baseSalary: "52000.00",
      },
    });
    const contractBody = contractRes.json();
    expect([200, 201]).toContain(contractRes.statusCode);
    expect(contractBody.data.wfStatus).toBe("WF_PENDING");

    let pending = await getPendingWorkflow(app, rhToken, "WF_CONTRAT_VALID");
    expect(pending?.step.stepId).toBe("SAISIE");

    const submitRes = await workflowAction(app, rhToken, {
      instanceId: pending!.instance.id,
      stepId: pending!.step.id,
      action: "SUBMIT",
    });
    expect(submitRes.statusCode).toBe(200);
    expect(submitRes.json().data.currentStep).toBe("VALID_N1");

    pending = await getPendingWorkflow(app, opsToken, "WF_CONTRAT_VALID");
    expect(pending?.step.stepId).toBe("VALID_N1");

    const approveN1 = await workflowAction(app, opsToken, {
      instanceId: pending!.instance.id,
      stepId: pending!.step.id,
      action: "APPROVE",
    });
    expect(approveN1.statusCode).toBe(200);
    expect(approveN1.json().data.currentStep).toBe("VALID_DRH");

    pending = await getPendingWorkflow(app, drhToken, "WF_CONTRAT_VALID");
    expect(pending?.step.stepId).toBe("VALID_DRH");

    const approveDrh = await workflowAction(app, drhToken, {
      instanceId: pending!.instance.id,
      stepId: pending!.step.id,
      action: "APPROVE",
    });
    expect(approveDrh.statusCode).toBe(200);
    expect(approveDrh.json().data.currentStep).toBe("SIGNE");

    pending = await getPendingWorkflow(app, drhToken, "WF_CONTRAT_VALID");
    expect(pending?.step.stepId).toBe("SIGNE");

    const signRes = await workflowAction(app, drhToken, {
      instanceId: pending!.instance.id,
      stepId: pending!.step.id,
      action: "SIGN",
    });
    expect(signRes.statusCode).toBe(200);
    expect(signRes.json().data.status).toBe("COMPLETED");
    expect(signRes.json().data.currentStep).toBe("DONE");
  });
});

describeIntegration("RLS tenant isolation", () => {
  let app: FastifyInstance;
  let tenant1Token: string;
  let tenant2Token: string;
  let tenant1EmployeeId: string;
  let pg: ReturnType<typeof postgres> | undefined;

  beforeAll(async () => {
    app = await createTestApp();
    pg = postgres(process.env.DATABASE_URL!, { max: 1 });
    tenant1Token = (await loginUser(app, "rh1@hiqore.com", "password123")).accessToken;

    const second = await import("./setup.js").then((m) => m.seedSecondTenant(pg));
    tenant2Token = (await loginUser(app, second.userEmail, second.password)).accessToken;

    const listRes = await app.inject({
      method: "GET",
      url: "/api/rh/salaries?pageSize=1",
      headers: authHeaders(tenant1Token),
    });
    tenant1EmployeeId = listRes.json().data[0].employeeId;
  });

  afterAll(async () => {
    if (pg) {
      const { cleanupSecondTenant } = await import("./setup.js");
      await cleanupSecondTenant(pg);
      await pg.end({ timeout: 2 });
    }
    await closeTestApp(app);
  });

  it("tenant-2 user sees empty employee list (RLS)", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/api/rh/salaries",
      headers: authHeaders(tenant2Token),
    });
    const body = res.json();

    expect([200, 201]).toContain(res.statusCode);
    expect(body.data).toEqual([]);
    expect(body.meta.total).toBe(0);
  });

  it("tenant-2 cannot access tenant-1 employee by id", async () => {
    const res = await app.inject({
      method: "GET",
      url: `/api/rh/salaries/${tenant1EmployeeId}`,
      headers: authHeaders(tenant2Token),
    });

    expect(res.statusCode).toBe(404);
  });
});
