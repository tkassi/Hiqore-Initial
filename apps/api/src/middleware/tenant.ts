import type postgres from "postgres";
import type { FastifyReply, FastifyRequest } from "fastify";
import { setTenantContext } from "../lib/tenant-context.js";
import { errorResponse } from "../types/api-response.js";

export function createExtractTenantMiddleware(
  pgClient: ReturnType<typeof postgres>,
) {
  return async function extractTenant(
    request: FastifyRequest,
    _reply: FastifyReply,
  ): Promise<void> {
    if (!request.user) {
      return;
    }

    const tenantId = request.user.tenantId;
    request.tenantId = tenantId;
    await setTenantContext(pgClient, tenantId);
    request.log.debug({ tenantId }, "RLS tenant context set on PG connection");
  };
}

export function requireTenant() {
  return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    if (!request.tenantId && !request.user?.tenantId) {
      await reply.status(400).send(
        errorResponse("TENANT_REQUIRED", "Tenant ID is required"),
      );
    }
  };
}

/** @deprecated Use createExtractTenantMiddleware */
export const createTenantMiddleware = createExtractTenantMiddleware;
