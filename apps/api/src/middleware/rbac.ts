import type { FastifyReply, FastifyRequest } from "fastify";
import { errorResponse } from "../types/api-response.js";
import type { UserRole } from "../types/fastify.js";
import { t } from "../utils/i18n.js";

const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  ADMIN: ["*"],
  PAIE_ADMIN: ["payslip:*", "employee:read", "contract:read", "situation:read"],
  DRH: [
    "employee:*",
    "contract:*",
    "situation:*",
    "workflow:*",
    "dashboard:read",
    "payslip:*",
  ],
  RH_MANAGER: [
    "employee:read",
    "employee:write",
    "contract:*",
    "situation:*",
    "workflow:*",
    "dashboard:read",
    "payslip:*",
  ],
  RH_GESTIONNAIRE: [
    "employee:read",
    "employee:write",
    "contract:read",
    "contract:write",
    "situation:*",
    "workflow:read",
    "workflow:write",
    "payslip:read",
  ],
  MANAGER: ["employee:read", "contract:read", "situation:read", "dashboard:read", "workflow:read", "workflow:write"],
  EMPLOYEE: ["employee:read:self"],
};

function hasPermission(role: UserRole, permission: string): boolean {
  const perms = ROLE_PERMISSIONS[role];
  if (perms.includes("*")) return true;
  if (perms.includes(permission)) return true;
  const [resource] = permission.split(":");
  return perms.includes(`${resource}:*`);
}

export function requireRole(...roles: UserRole[]) {
  return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    const user = request.user;
    if (!user) {
      await reply.status(401).send(errorResponse("UNAUTHORIZED", t("auth.unauthorized")));
      return;
    }
    if (!roles.includes(user.role)) {
      await reply.status(403).send(errorResponse("FORBIDDEN", t("auth.forbidden")));
    }
  };
}

export function requirePermission(permission: string) {
  return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    const user = request.user;
    if (!user) {
      await reply.status(401).send(errorResponse("UNAUTHORIZED", t("auth.unauthorized")));
      return;
    }
    if (!hasPermission(user.role, permission)) {
      await reply.status(403).send(errorResponse("FORBIDDEN", t("auth.forbidden")));
    }
  };
}
