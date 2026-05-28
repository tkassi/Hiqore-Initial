import type { FastifyRequest } from "fastify";
import type { AuditContext } from "../services/audit-trail.service.js";
import type { AuthUser } from "../types/fastify.js";

export function auditContextFromRequest(
  request: FastifyRequest,
  user: AuthUser,
): AuditContext {
  return {
    tenantId: user.tenantId,
    userId: user.id,
    userRole: user.role,
    ipAddress: request.ip,
    sessionId: request.correlationId,
  };
}

export function historyContextFromRequest(
  request: FastifyRequest,
  user: AuthUser,
): { userId: string; userRole: string; ipAddress?: string; sessionId?: string } {
  return {
    userId: user.id,
    userRole: user.role,
    ipAddress: request.ip,
    sessionId: request.correlationId,
  };
}
