import { WorkflowActionBodySchema } from "@hiqore/shared-types";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { WorkflowService } from "../services/workflow.service.js";
import { successResponse } from "../types/api-response.js";
import { zodBody } from "../lib/zod-openapi.js";

export class WorkflowController {
  constructor(private readonly workflowService: WorkflowService) {}

  listPending = async (request: FastifyRequest, reply: FastifyReply) => {
    const tenantId = request.user!.tenantId;
    const items = await this.workflowService.listPending(tenantId, request.user!);
    return reply.send(successResponse(items));
  };

  action = async (request: FastifyRequest, reply: FastifyReply) => {
    const body = WorkflowActionBodySchema.parse(request.body);
    const tenantId = request.user!.tenantId;
    const user = request.user!;
    const result = await this.workflowService.executeAction(
      tenantId,
      body,
      user.id,
      user.role,
    );
    return reply.send(successResponse(result));
  };
}

export const workflowActionSchema = {
  tags: ["Workflows"],
  security: [{ bearerAuth: [] }],
  summary: "Execute workflow action on a step",
  body: zodBody(WorkflowActionBodySchema),
};
