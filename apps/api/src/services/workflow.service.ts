import { Queue, Worker } from "bullmq";
import type { WorkflowActionBody, WorkflowConfig } from "@hiqore/shared-types";
import { getWorkflowConfig, WF_CONTRAT_VALID } from "../config/workflow-config.js";
import type { Env } from "../config/env.js";
import { resolveNextStep } from "../lib/workflow-engine.js";
import type { WorkflowRepository } from "../repositories/workflow.repository.js";
import type { AuthUser } from "../types/fastify.js";

export class WorkflowService {
  private readonly notificationsQueue: Queue;

  constructor(
    private readonly workflowRepo: WorkflowRepository,
    private readonly env: Env,
  ) {
    const connection = { url: env.REDIS_URL };
    this.notificationsQueue = new Queue("notifications", { connection });
  }

  startWorkers(logger: { info: (obj: unknown, msg?: string) => void }): void {
    const connection = { url: this.env.REDIS_URL };

    new Worker(
      "workflow-escalation",
      async () => {
        await this.escalateOverdueSteps();
      },
      { connection },
    );

    const escalationQueue = new Queue("workflow-escalation", { connection });
    void escalationQueue.add(
      "escalation-cron",
      {},
      {
        repeat: { pattern: "0 8 * * *" },
        jobId: "daily-escalation",
      },
    );

    new Worker(
      "workflow",
      async (job) => {
        logger.info({ job: job.data }, "[workflow] job processed");
      },
      { connection },
    );

    new Worker(
      "notifications",
      async (job) => {
        logger.info({ job: job.data }, "[notifications] MVP log — email V1");
      },
      { connection },
    );
  }

  async createInstance(
    wfCode: string,
    entityType: string,
    entityId: string,
    tenantId: string,
    createdBy: string,
  ) {
    const config = getWorkflowConfig(wfCode);
    const initialStepId = "SAISIE";
    const stepConfig = config.steps[initialStepId];
    if (!stepConfig) {
      throw Object.assign(new Error("Invalid workflow config"), { statusCode: 500 });
    }

    const instance = await this.workflowRepo.createInstance(
      wfCode,
      entityType,
      entityId,
      tenantId,
      createdBy,
      config,
      initialStepId,
    );

    if (!instance) {
      throw Object.assign(new Error("Failed to create workflow instance"), { statusCode: 500 });
    }

    await this.workflowRepo.createStep(tenantId, {
      instanceId: instance.id,
      stepId: initialStepId,
      stepLabel: stepConfig.label,
      actorRole: stepConfig.actor.type === "role" ? stepConfig.actor.role : "RH_GESTIONNAIRE",
    });

    await this.workflowRepo.updateContractWfStatus(tenantId, entityId, "WF_PENDING");
    await this.enqueueNotification(tenantId, "WORKFLOW_STARTED", { instanceId: instance.id, wfCode });

    return instance;
  }

  async listPending(tenantId: string, user: AuthUser) {
    return this.workflowRepo.listPending(tenantId, user.role, user.id);
  }

  async executeAction(
    tenantId: string,
    input: WorkflowActionBody,
    userId: string,
    userRole: string,
  ) {
    const instance = await this.workflowRepo.findInstance(tenantId, input.instanceId);
    if (!instance || instance.status !== "PENDING") {
      throw Object.assign(new Error("Workflow instance not found or closed"), { statusCode: 404 });
    }

    const step = await this.workflowRepo.findStepById(tenantId, input.stepId);
    if (!step || step.status !== "PENDING" || step.instanceId !== instance.id) {
      throw Object.assign(new Error("Workflow step not found or already completed"), { statusCode: 404 });
    }

    const config = (instance.configSnapshot as WorkflowConfig | null) ?? WF_CONTRAT_VALID;
    const stepConfig = config.steps[step.stepId];
    if (!stepConfig?.actions.includes(input.action)) {
      throw Object.assign(new Error(`Action ${input.action} not allowed on step ${step.stepId}`), {
        statusCode: 400,
      });
    }

    const ctx = await this.workflowRepo.getContractContext(tenantId, instance.entityId);
    const context: Record<string, unknown> = {
      base_salary: ctx?.base_salary ?? "0",
      managerEmployeeId: ctx?.managerEmployeeId,
    };

    if (input.action === "ASK_INFO") {
      await this.workflowRepo.completeStep(tenantId, step.id, input.action, input.comment);
      await this.enqueueNotification(tenantId, "WORKFLOW_ASK_INFO", {
        instanceId: instance.id,
        stepId: step.stepId,
        comment: input.comment,
      });
      return { instanceId: instance.id, currentStep: step.stepId, status: "PENDING" as const };
    }

    const nextStepId = resolveNextStep(config, step.stepId, input.action, context);
    await this.workflowRepo.completeStep(tenantId, step.id, input.action, input.comment);

    if (nextStepId === "DONE") {
      await this.workflowRepo.updateInstanceCurrentStep(
        tenantId,
        instance.id,
        null,
        "COMPLETED",
        userId,
      );
      if (instance.entityType === "CONTRACT") {
        await this.workflowRepo.updateContractWfStatus(tenantId, instance.entityId, "APPROVED");
      }
      await this.enqueueNotification(tenantId, "WORKFLOW_COMPLETED", { instanceId: instance.id });
      return { instanceId: instance.id, currentStep: "DONE", status: "COMPLETED" as const };
    }

    if (input.action === "REJECT") {
      await this.workflowRepo.updateInstanceCurrentStep(
        tenantId,
        instance.id,
        nextStepId,
        "PENDING",
        userId,
      );
    } else {
      await this.workflowRepo.updateInstanceCurrentStep(
        tenantId,
        instance.id,
        nextStepId,
        "PENDING",
        userId,
      );
    }

    const nextConfig = config.steps[nextStepId];
    if (nextConfig) {
      const dueDate =
        nextConfig.delayHours != null
          ? new Date(Date.now() + nextConfig.delayHours * 3600 * 1000)
          : undefined;

      const actor = this.resolveActor(nextConfig, context, userRole);
      await this.workflowRepo.createStep(tenantId, {
        instanceId: instance.id,
        stepId: nextStepId,
        stepLabel: nextConfig.label,
        actorId: actor.actorId,
        actorRole: actor.actorRole,
        dueDate,
      });
    }

    await this.enqueueNotification(tenantId, "WORKFLOW_STEP", {
      instanceId: instance.id,
      from: step.stepId,
      to: nextStepId,
      action: input.action,
    });

    return { instanceId: instance.id, currentStep: nextStepId, status: "PENDING" as const };
  }

  async escalateOverdueSteps(): Promise<number> {
    const overdue = await this.workflowRepo.findOverdueSteps();
    let count = 0;

    for (const { instance, step } of overdue) {
      const config = (instance.configSnapshot as WorkflowConfig | null) ?? WF_CONTRAT_VALID;
      const stepConfig = config.steps[step.stepId];
      if (stepConfig?.escalateTo) {
        await this.workflowRepo.reassignStep(instance.tenantId, step.id, stepConfig.escalateTo);
        await this.enqueueNotification(instance.tenantId, "WORKFLOW_ESCALATED", {
          instanceId: instance.id,
          stepId: step.stepId,
          escalateTo: stepConfig.escalateTo,
        });
        count++;
      }
    }

    console.log(`[workflow] Escalated ${count} overdue step(s)`);
    return count;
  }

  private resolveActor(
    stepConfig: WorkflowConfig["steps"][string],
    context: Record<string, unknown>,
    fallbackRole: string,
  ): { actorId?: string; actorRole?: string } {
    const actor = stepConfig.actor;
    if (actor.type === "role") {
      return { actorRole: actor.role };
    }
    if (actor.type === "manager") {
      const managerId = context["managerEmployeeId"];
      return {
        actorId: typeof managerId === "string" ? managerId : undefined,
        actorRole: "MANAGER",
      };
    }
    if (actor.type === "signataire") {
      const salary = parseFloat(String(context["base_salary"] ?? "0"));
      return salary >= 50000 ? { actorRole: "DRH" } : { actorRole: "RH_MANAGER" };
    }
    return { actorRole: fallbackRole };
  }

  private async enqueueNotification(
    tenantId: string,
    type: string,
    payload: Record<string, unknown>,
  ): Promise<void> {
    console.log(`[notifications] ${type}`, { tenantId, ...payload });
    await this.notificationsQueue.add(type, { tenantId, ...payload });
  }
}
