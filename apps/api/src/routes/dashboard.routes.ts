import { DashboardPeriodQuerySchema } from "@hiqore/shared-types";
import type { FastifyInstance } from "fastify";
import { dashboardRhSchema, type DashboardController } from "../controllers/dashboard.controller.js";
import { zodQuery } from "../lib/zod-openapi.js";
import { requirePermission } from "../middleware/rbac.js";

export async function dashboardRoutes(
  app: FastifyInstance,
  controller: DashboardController,
) {
  app.get("/rh", {
    preHandler: requirePermission("dashboard:read"),
    schema: {
      ...dashboardRhSchema,
      querystring: zodQuery(DashboardPeriodQuerySchema),
    },
    handler: controller.rhDashboard,
  });
}
