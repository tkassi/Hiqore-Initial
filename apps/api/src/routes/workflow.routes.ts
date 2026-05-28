import type { FastifyInstance } from "fastify";
import { workflowActionSchema, type WorkflowController } from "../controllers/workflow.controller.js";
import { requirePermission } from "../middleware/rbac.js";

export async function workflowRoutes(
  app: FastifyInstance,
  controller: WorkflowController,
) {
  app.get("/workflows/pending", {
    preHandler: requirePermission("workflow:read"),
    schema: { tags: ["Workflows"], security: [{ bearerAuth: [] }] },
    handler: controller.listPending,
  });

  app.post("/workflows/action", {
    preHandler: requirePermission("workflow:write"),
    schema: workflowActionSchema,
    handler: controller.action,
  });
}
