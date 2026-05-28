import type { FastifyInstance, FastifyError } from "fastify";
import fp from "fastify-plugin";
import { ZodError } from "zod";
import { errorResponse } from "../types/api-response.js";

async function errorHandlerPlugin(app: FastifyInstance) {
  app.setErrorHandler((error: FastifyError, request, reply) => {
    request.log.error({ err: error }, "Request error");

    if (error instanceof ZodError) {
      return reply.status(400).send(
        errorResponse("VALIDATION_ERROR", "Validation failed", error.flatten()),
      );
    }

    if (error.validation) {
      return reply.status(400).send(
        errorResponse("VALIDATION_ERROR", error.message, error.validation),
      );
    }

    const statusCode = error.statusCode ?? 500;
    const code = error.code ?? "INTERNAL_ERROR";
    const message =
      statusCode >= 500 ? "Internal server error" : (error.message || "Request failed");

    return reply.status(statusCode).send(errorResponse(code, message));
  });

  app.setNotFoundHandler((_request, reply) => {
    return reply.status(404).send(errorResponse("NOT_FOUND", "Route not found"));
  });
}

export default fp(errorHandlerPlugin, { name: "error-handler" });
