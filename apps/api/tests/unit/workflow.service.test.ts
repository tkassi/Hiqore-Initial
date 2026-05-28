import { beforeEach, describe, expect, it, vi } from "vitest";
import { WF_CONTRAT_VALID } from "../../src/config/workflow-config.js";
import { resolveNextStep } from "../../src/lib/workflow-engine.js";
import type { WorkflowRepository } from "../../src/repositories/workflow.repository.js";
import { WorkflowService } from "../../src/services/workflow.service.js";
import type { Env } from "../../src/config/env.js";

vi.mock("bullmq", () => ({
  Queue: vi.fn().mockImplementation(() => ({
    add: vi.fn().mockResolvedValue(undefined),
  })),
  Worker: vi.fn(),
}));

const testEnv: Env = {
  NODE_ENV: "test",
  PORT: 3000,
  HOST: "0.0.0.0",
  LOG_LEVEL: "error",
  DATABASE_URL: "postgresql://localhost/test",
  REDIS_URL: "redis://localhost:6379",
  JWT_PRIVATE_KEY: "dummy",
  JWT_PUBLIC_KEY: "dummy",
  JWT_ACCESS_TTL: "15m",
  JWT_REFRESH_TTL: "7d",
  CORS_ORIGIN: "http://localhost:5173",
  RATE_LIMIT_MAX: 1000,
  RATE_LIMIT_WINDOW_MS: 60000,
};

describe("workflow-engine resolveNextStep", () => {
  it("follows SAISIE.SUBMIT → VALID_N1", () => {
    expect(resolveNextStep(WF_CONTRAT_VALID, "SAISIE", "SUBMIT", {})).toBe("VALID_N1");
  });

  it("skips VALID_DRH when base_salary < 50000", () => {
    expect(
      resolveNextStep(WF_CONTRAT_VALID, "VALID_N1", "APPROVE", { base_salary: "42000" }),
    ).toBe("SIGNE");
  });

  it("routes to VALID_DRH when base_salary >= 50000", () => {
    expect(
      resolveNextStep(WF_CONTRAT_VALID, "VALID_N1", "APPROVE", { base_salary: "52000" }),
    ).toBe("VALID_DRH");
  });

  it("rejects invalid transition", () => {
    expect(() => resolveNextStep(WF_CONTRAT_VALID, "SIGNE", "APPROVE", {})).toThrow(
      expect.objectContaining({ statusCode: 400 }),
    );
  });
});

describe("WorkflowService.executeAction", () => {
  let workflowRepo: WorkflowRepository;
  let service: WorkflowService;

  const instance = {
    id: "inst-1",
    wfCode: "WF_CONTRAT_VALID",
    entityType: "CONTRACT",
    entityId: "ctr-1",
    currentStep: "VALID_N1",
    status: "PENDING" as const,
    configSnapshot: WF_CONTRAT_VALID,
    tenantId: "tenant-demo-1",
    createdBy: "user-1",
    updatedBy: "user-1",
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const step = {
    id: "step-1",
    instanceId: "inst-1",
    stepId: "VALID_N1",
    stepLabel: "Validation N+1",
    actorId: null,
    actorRole: "MANAGER",
    action: null,
    comment: null,
    status: "PENDING" as const,
    dueDate: null,
    completedAt: null,
    tenantId: "tenant-demo-1",
  };

  beforeEach(() => {
    workflowRepo = {
      findInstance: vi.fn().mockResolvedValue(instance),
      findStepById: vi.fn().mockResolvedValue(step),
      getContractContext: vi.fn().mockResolvedValue({
        base_salary: "42000",
        managerEmployeeId: "mgr-1",
      }),
      completeStep: vi.fn().mockResolvedValue(undefined),
      updateInstanceCurrentStep: vi.fn().mockResolvedValue(undefined),
      createStep: vi.fn().mockResolvedValue(undefined),
      updateContractWfStatus: vi.fn().mockResolvedValue(undefined),
    } as unknown as WorkflowRepository;

    service = new WorkflowService(workflowRepo, testEnv);
  });

  it("executes APPROVE and skips DRH for low salary", async () => {
    const result = await service.executeAction(
      "tenant-demo-1",
      { instanceId: "inst-1", stepId: "step-1", action: "APPROVE" },
      "user-mgr",
      "MANAGER",
    );

    expect(result.currentStep).toBe("SIGNE");
    expect(workflowRepo.createStep).toHaveBeenCalledWith(
      "tenant-demo-1",
      expect.objectContaining({ stepId: "SIGNE" }),
    );
  });

  it("rejects disallowed action on step", async () => {
    await expect(
      service.executeAction(
        "tenant-demo-1",
        { instanceId: "inst-1", stepId: "step-1", action: "SIGN" },
        "user-mgr",
        "MANAGER",
      ),
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it("completes workflow on SIGN → DONE", async () => {
    vi.mocked(workflowRepo.findStepById).mockResolvedValue({
      ...step,
      stepId: "SIGNE",
      actorRole: "DRH",
    });
    vi.mocked(workflowRepo.getContractContext).mockResolvedValue({
      base_salary: "52000",
      managerEmployeeId: "mgr-1",
    });

    const signStep = { ...step, stepId: "SIGNE", actorRole: "DRH" };
    vi.mocked(workflowRepo.findStepById).mockResolvedValue(signStep);

    const result = await service.executeAction(
      "tenant-demo-1",
      { instanceId: "inst-1", stepId: "step-1", action: "SIGN" },
      "user-drh",
      "DRH",
    );

    expect(result.status).toBe("COMPLETED");
    expect(result.currentStep).toBe("DONE");
    expect(workflowRepo.updateContractWfStatus).toHaveBeenCalledWith(
      "tenant-demo-1",
      "ctr-1",
      "APPROVED",
    );
  });
});
