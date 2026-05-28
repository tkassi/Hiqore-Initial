import { TenantFieldEntityQuerySchema, TenantFieldSchema } from "@hiqore/shared-types";
import type { FastifyInstance } from "fastify";
import type { MetaController } from "../controllers/meta.controller.js";
import { zodQuery, zodResponse } from "../lib/zod-openapi.js";
import { requirePermission } from "../middleware/rbac.js";

export async function metaRoutes(app: FastifyInstance, controller: MetaController) {
  app.get("/tenant-fields", {
    preHandler: requirePermission("employee:read"),
    schema: {
      tags: ["Meta"],
      security: [{ bearerAuth: [] }],
      summary: "Schéma des champs custom tenant (CONTRACT | SITUATION)",
      querystring: zodQuery(TenantFieldEntityQuerySchema),
      response: zodResponse(TenantFieldSchema.array()),
    },
    handler: controller.listTenantFields,
  });
}
