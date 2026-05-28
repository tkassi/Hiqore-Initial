import {
  salAdminSituation,
  salContract,
  workflowInstance,
  workflowStep,
} from "@hiqore/db";
import { and, desc, eq, lt, sql } from "drizzle-orm";
import type { WorkflowConfig } from "@hiqore/shared-types";
import { BaseRepository } from "./base.repository.js";

export type WorkflowAction = "APPROVE" | "REJECT" | "SUBMIT" | "SIGN" | "ASK_INFO";

export class WorkflowRepository extends BaseRepository {
  async createInstance(
    wfCode: string,
    entityType: string,
    entityId: string,
    tenantId: string,
    createdBy: string,
    config: WorkflowConfig,
    initialStepId: string,
  ) {
    return this.withTenant(tenantId, async () => {
      const [instance] = await this.db
        .insert(workflowInstance)
        .values({
          wfCode,
          entityType,
          entityId,
          currentStep: initialStepId,
          status: "PENDING",
          configSnapshot: config as unknown as Record<string, unknown>,
          tenantId,
          createdBy,
          updatedBy: createdBy,
        })
        .returning();

      return instance;
    });
  }

  async createStep(
    tenantId: string,
    params: {
      instanceId: string;
      stepId: string;
      stepLabel: string;
      actorId?: string;
      actorRole?: string;
      dueDate?: Date;
    },
  ) {
    return this.withTenant(tenantId, async () => {
      const [step] = await this.db
        .insert(workflowStep)
        .values({
          instanceId: params.instanceId,
          stepId: params.stepId,
          stepLabel: params.stepLabel,
          actorId: params.actorId ?? null,
          actorRole: params.actorRole ?? null,
          status: "PENDING",
          dueDate: params.dueDate ?? null,
          tenantId,
        })
        .returning();
      return step;
    });
  }

  async findInstance(tenantId: string, instanceId: string) {
    return this.withTenant(tenantId, async () => {
      const [row] = await this.db
        .select()
        .from(workflowInstance)
        .where(and(eq(workflowInstance.tenantId, tenantId), eq(workflowInstance.id, instanceId)))
        .limit(1);
      return row;
    });
  }

  async findStepById(tenantId: string, stepUuid: string) {
    return this.withTenant(tenantId, async () => {
      const [row] = await this.db
        .select()
        .from(workflowStep)
        .where(and(eq(workflowStep.tenantId, tenantId), eq(workflowStep.id, stepUuid)))
        .limit(1);
      return row;
    });
  }

  async findPendingStepForInstance(tenantId: string, instanceId: string) {
    return this.withTenant(tenantId, async () => {
      const [row] = await this.db
        .select()
        .from(workflowStep)
        .where(
          and(
            eq(workflowStep.tenantId, tenantId),
            eq(workflowStep.instanceId, instanceId),
            eq(workflowStep.status, "PENDING"),
          ),
        )
        .orderBy(desc(workflowStep.dueDate))
        .limit(1);
      return row;
    });
  }

  async listPending(tenantId: string, actorRole: string, actorId?: string) {
    return this.withTenant(tenantId, async () =>
      this.db
        .select({ instance: workflowInstance, step: workflowStep })
        .from(workflowStep)
        .innerJoin(workflowInstance, eq(workflowStep.instanceId, workflowInstance.id))
        .where(
          and(
            eq(workflowStep.tenantId, tenantId),
            eq(workflowStep.status, "PENDING"),
            eq(workflowInstance.status, "PENDING"),
            sql`(${workflowStep.actorRole} = ${actorRole} OR ${workflowStep.actorId} = ${actorId ?? ""})`,
          ),
        )
        .orderBy(desc(workflowStep.dueDate)),
    );
  }

  async completeStep(
    tenantId: string,
    stepUuid: string,
    action: WorkflowAction,
    comment?: string,
  ) {
    return this.withTenant(tenantId, async () =>
      this.db
        .update(workflowStep)
        .set({
          action,
          comment,
          status: "COMPLETED",
          completedAt: new Date(),
        })
        .where(eq(workflowStep.id, stepUuid))
        .returning(),
    );
  }

  async updateInstanceCurrentStep(
    tenantId: string,
    instanceId: string,
    currentStep: string | null,
    status: "PENDING" | "COMPLETED" | "REJECTED",
    updatedBy: string,
  ) {
    return this.withTenant(tenantId, async () =>
      this.db
        .update(workflowInstance)
        .set({
          currentStep,
          status,
          updatedBy,
          updatedAt: new Date(),
        })
        .where(eq(workflowInstance.id, instanceId))
        .returning(),
    );
  }

  async updateContractWfStatus(tenantId: string, contractId: string, wfStatus: string) {
    return this.withTenant(tenantId, async () =>
      this.db
        .update(salContract)
        .set({ wfStatus, updatedAt: new Date() })
        .where(and(eq(salContract.tenantId, tenantId), eq(salContract.contractId, contractId))),
    );
  }

  async getContractContext(tenantId: string, contractId: string) {
    return this.withTenant(tenantId, async () => {
      const [contract] = await this.db
        .select()
        .from(salContract)
        .where(and(eq(salContract.tenantId, tenantId), eq(salContract.contractId, contractId)))
        .limit(1);

      if (!contract) return null;

      const [situation] = await this.db
        .select()
        .from(salAdminSituation)
        .where(
          and(
            eq(salAdminSituation.tenantId, tenantId),
            eq(salAdminSituation.employeeId, contract.employeeId),
            eq(salAdminSituation.isCurrent, true),
          ),
        )
        .limit(1);

      return {
        contract,
        managerEmployeeId: situation?.managerEmployeeId ?? null,
        base_salary: contract.baseSalary ?? "0",
      };
    });
  }

  async findOverdueSteps(tenantId?: string) {
    const now = new Date();
    if (tenantId) {
      return this.withTenant(tenantId, async () =>
        this.db
          .select({ instance: workflowInstance, step: workflowStep })
          .from(workflowStep)
          .innerJoin(workflowInstance, eq(workflowStep.instanceId, workflowInstance.id))
          .where(
            and(
              eq(workflowStep.status, "PENDING"),
              lt(workflowStep.dueDate, now),
            ),
          ),
      );
    }

    return this.db
      .select({ instance: workflowInstance, step: workflowStep })
      .from(workflowStep)
      .innerJoin(workflowInstance, eq(workflowStep.instanceId, workflowInstance.id))
      .where(and(eq(workflowStep.status, "PENDING"), lt(workflowStep.dueDate, now)));
  }

  async reassignStep(tenantId: string, stepUuid: string, actorRole: string) {
    return this.withTenant(tenantId, async () =>
      this.db
        .update(workflowStep)
        .set({ actorRole, comment: "Escalated due to overdue SLA" })
        .where(eq(workflowStep.id, stepUuid))
        .returning(),
    );
  }
}
