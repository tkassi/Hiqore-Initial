import { randomUUID } from "node:crypto";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

export async function correlationIdHook(
  request: FastifyRequest,
  _reply: FastifyReply,
) {
  const incoming = request.headers["x-correlation-id"];
  const correlationId =
    typeof incoming === "string" && incoming.length > 0 ? incoming : randomUUID();
  request.correlationId = correlationId;
  request.log = request.log.child({ correlationId });
}

export function registerLoggerHooks(app: FastifyInstance) {
  app.addHook("onRequest", correlationIdHook);
  app.addHook("onSend", async (request, reply, payload) => {
    reply.header("x-correlation-id", request.correlationId ?? "");
    return payload;
  });
}
