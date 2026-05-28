import type { Database } from "@hiqore/db";
import type { FastifyReply, FastifyRequest } from "fastify";

export type UserRole =
  | "ADMIN"
  | "PAIE_ADMIN"
  | "RH_GESTIONNAIRE"
  | "RH_MANAGER"
  | "DRH"
  | "MANAGER"
  | "EMPLOYEE";

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  tenantId: string;
  employeeId: string | null;
}

declare module "fastify" {
  interface FastifyInstance {
    db: Database;
  }

  interface FastifyRequest {
    user?: AuthUser;
    tenantId?: string;
    correlationId?: string;
    dbWithTenant?: Database;
  }
}

export type AuthenticatedRequest = FastifyRequest & { user: AuthUser };

export type RouteHandler = (
  request: FastifyRequest,
  reply: FastifyReply,
) => Promise<unknown>;
