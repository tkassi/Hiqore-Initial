import { Worker } from "bullmq";
import type { Env } from "../config/env.js";
import type { AppLogger } from "../utils/logger.js";

export interface WorkflowJobData {
  instanceId: string;
  action: string;
  userId: string;
  tenantId: string;
}

export function createWorkflowWorker(env: Env, logger: AppLogger): Worker<WorkflowJobData> {
  const worker = new Worker<WorkflowJobData>(
    "workflow",
    async (job) => {
      logger.info({ jobId: job.id, data: job.data }, "Processing workflow job");
      // Extension point: notifications, emails, external HRIS sync
    },
    { connection: { url: env.REDIS_URL } },
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err }, "Workflow job failed");
  });

  return worker;
}
