import type { FastifyInstance } from "fastify";
import type { ReferenceController } from "../controllers/reference.controller.js";

export async function referenceRoutes(
  app: FastifyInstance,
  controller: ReferenceController,
) {
  app.get("/references", {
    schema: { tags: ["References"] },
    handler: controller.listTables,
  });

  app.get("/references/:refTableId/values", {
    schema: { tags: ["References"] },
    handler: controller.listValues,
  });
}
