import { RefValueResponseSchema } from "@hiqore/shared-types";
import { z } from "zod";
import type { FastifyInstance } from "fastify";
import type { ReferenceController } from "../controllers/reference.controller.js";
import { zodResponse } from "../lib/zod-openapi.js";

export async function refRoutes(app: FastifyInstance, controller: ReferenceController) {
  app.get("/:tableId", {
    schema: {
      tags: ["Referentials"],
      summary: "List active reference values for a table",
      params: {
        type: "object",
        properties: { tableId: { type: "string" } },
        required: ["tableId"],
      },
      response: zodResponse(z.array(RefValueResponseSchema)),
    },
    handler: controller.listValuesByTableId,
  });
}
