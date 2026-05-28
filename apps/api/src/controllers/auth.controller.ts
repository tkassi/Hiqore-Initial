import type { FastifyReply, FastifyRequest } from "fastify";
import {
  LoginSchema,
  LogoutSchema,
  MfaVerifySchema,
  RefreshSchema,
} from "@hiqore/shared-types";
import type { AuthService } from "../services/auth.service.js";
import { successResponse, errorResponse } from "../types/api-response.js";

function authContext(request: FastifyRequest) {
  return {
    ipAddress: request.ip,
    userAgent: request.headers["user-agent"] ?? "unknown",
  };
}

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  login = async (request: FastifyRequest, reply: FastifyReply) => {
    const body = LoginSchema.parse(request.body);
    const result = await this.authService.login(body, authContext(request));
    return reply.send(successResponse(result));
  };

  verifyMfa = async (request: FastifyRequest, reply: FastifyReply) => {
    const body = MfaVerifySchema.parse(request.body);
    const result = await this.authService.verifyMfa(body, authContext(request));
    return reply.send(successResponse(result));
  };

  refresh = async (request: FastifyRequest, reply: FastifyReply) => {
    const body = RefreshSchema.parse(request.body);
    const result = await this.authService.refreshToken(body.refreshToken);
    return reply.send(successResponse(result));
  };

  logout = async (request: FastifyRequest, reply: FastifyReply) => {
    const body = LogoutSchema.parse(request.body);
    const result = await this.authService.logout(body.refreshToken);
    return reply.send(successResponse(result));
  };

  me = async (request: FastifyRequest, reply: FastifyReply) => {
    const user = request.user;
    if (!user) {
      return reply.status(401).send(errorResponse("UNAUTHORIZED", "Unauthorized"));
    }
    const profile = await this.authService.getProfile(user.id, user.tenantId);
    return reply.send(successResponse(profile));
  };

  setupMfa = async (request: FastifyRequest, reply: FastifyReply) => {
    const user = request.user;
    if (!user) {
      return reply.status(401).send(errorResponse("UNAUTHORIZED", "Unauthorized"));
    }
    const result = await this.authService.setupMfa(user.id, user.tenantId, user.email);
    return reply.send(successResponse(result));
  };
}
