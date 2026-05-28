import type { ZodTypeAny } from "zod";
import { zodToJsonSchema } from "zod-to-json-schema";

export function zodBody(schema: ZodTypeAny) {
  return zodToJsonSchema(schema, { $refStrategy: "none" }) as Record<string, unknown>;
}

export function zodQuery(schema: ZodTypeAny) {
  return zodToJsonSchema(schema, { $refStrategy: "none" }) as Record<string, unknown>;
}

export function zodResponse(schema: ZodTypeAny) {
  return {
    200: {
      description: "Successful response",
      content: {
        "application/json": {
          schema: {
            type: "object",
            properties: {
              success: { type: "boolean", enum: [true] },
              data: zodToJsonSchema(schema, { $refStrategy: "none" }),
            },
            required: ["success", "data"],
          },
        },
      },
    },
  };
}
