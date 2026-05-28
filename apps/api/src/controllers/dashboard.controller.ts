import { DashboardPeriodQuerySchema, DashboardRhResponseSchema } from "@hiqore/shared-types";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { DashboardService } from "../services/dashboard.service.js";
import { successResponse } from "../types/api-response.js";
import { zodResponse } from "../lib/zod-openapi.js";

export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  rhDashboard = async (request: FastifyRequest, reply: FastifyReply) => {
    const query = DashboardPeriodQuerySchema.parse(request.query);
    const tenantId = request.user!.tenantId;
    const data = await this.dashboardService.getRhDashboard(tenantId, query);
    return reply.send(successResponse(data));
  };
}

export const dashboardRhSchema = {
  tags: ["Dashboard"],
  security: [{ bearerAuth: [] }],
  summary: "Tableau de bord RH (KPIs, effectifs, embauches, fins CDD)",
  response: zodResponse(DashboardRhResponseSchema),
};
