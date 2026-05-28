import { jwtVerify } from "jose";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { JwtKeys } from "../config/auth.js";
import { errorResponse } from "../types/api-response.js";
import type { UserRole } from "../types/fastify.js";
import { t } from "../utils/i18n.js";

export function createAuthenticateMiddleware(keys: JwtKeys) {
  return async function authenticate(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<void> {
    const header = request.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      await reply.status(401).send(
        errorResponse("UNAUTHORIZED", t("auth.unauthorized")),
      );
      return;
    }

    const token = header.slice(7);
    try {
      const { payload } = await jwtVerify(token, keys.publicKey, {
        algorithms: ["RS256"],
      });

      if (payload["type"] !== "access") {
        throw new Error("Invalid token type");
      }

      const sub = payload.sub;
      const email = payload["email"];
      const role = payload["role"];
      const tenantId = payload["tenantId"];
      const employeeId = payload["employeeId"];

      if (
        typeof sub !== "string" ||
        typeof email !== "string" ||
        typeof role !== "string" ||
        typeof tenantId !== "string"
      ) {
        throw new Error("Invalid token payload");
      }

      request.user = {
        id: sub,
        email,
        role: role as UserRole,
        tenantId,
        employeeId: typeof employeeId === "string" ? employeeId : null,
      };
    } catch {
      await reply.status(401).send(
        errorResponse("UNAUTHORIZED", t("auth.unauthorized")),
      );
    }
  };
}

/** @deprecated Use createAuthenticateMiddleware */
export const createAuthMiddleware = createAuthenticateMiddleware;
