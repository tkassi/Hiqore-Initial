import {
  LoginSchema,
  LoginResponseSchema,
  LogoutSchema,
  MfaSetupResponseSchema,
  MfaVerifySchema,
  RefreshSchema,
  AuthTokensResponseSchema,
  UserProfileSchema,
} from "@hiqore/shared-types";
import type { FastifyInstance } from "fastify";
import type { AuthController } from "../controllers/auth.controller.js";
import { zodBody, zodResponse } from "../lib/zod-openapi.js";
import { createAuthenticateMiddleware } from "../middleware/auth.js";
import { requireRole } from "../middleware/rbac.js";
import type { JwtKeys } from "../config/auth.js";

const apiResponse = (dataSchema: Parameters<typeof zodResponse>[0]) => ({
  tags: ["Auth"],
  response: zodResponse(dataSchema),
});

export async function authRoutes(
  app: FastifyInstance,
  controller: AuthController,
  keys: JwtKeys,
) {
  const authenticate = createAuthenticateMiddleware(keys);

  app.post("/login", {
    config: {
      rateLimit: {
        max: 50,
        timeWindow: 60_000,
        keyGenerator: (request) => request.ip,
      },
    },
    schema: {
      ...apiResponse(LoginResponseSchema),
      summary: "Authenticate with email and password",
      description:
        "Returns JWT tokens on success, or a temporary MFA token if two-factor authentication is required (ADMIN, DRH roles).",
      body: zodBody(LoginSchema),
    },
    handler: controller.login,
  });

  app.post("/mfa/verify", {
    schema: {
      ...apiResponse(AuthTokensResponseSchema),
      summary: "Verify MFA TOTP code",
      description: "Exchange tempToken + 6-digit TOTP code for access/refresh tokens.",
      body: zodBody(MfaVerifySchema),
    },
    handler: controller.verifyMfa,
  });

  app.post("/refresh", {
    schema: {
      ...apiResponse(AuthTokensResponseSchema),
      summary: "Rotate refresh token",
      description: "Validates refresh JWT, revokes old jti, issues new token pair.",
      body: zodBody(RefreshSchema),
    },
    handler: controller.refresh,
  });

  app.post("/logout", {
    schema: {
      tags: ["Auth"],
      summary: "Revoke refresh token",
      description: "Invalidates the refresh token jti stored in the database.",
      body: zodBody(LogoutSchema),
      response: {
        200: {
          description: "Logout successful",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean" },
                  data: {
                    type: "object",
                    properties: { loggedOut: { type: "boolean" } },
                  },
                },
              },
            },
          },
        },
      },
    },
    handler: controller.logout,
  });

  app.get("/me", {
    preHandler: authenticate,
    schema: {
      ...apiResponse(UserProfileSchema),
      summary: "Get current user profile",
      security: [{ bearerAuth: [] }],
    },
    handler: controller.me,
  });

  app.post("/mfa/setup", {
    preHandler: [authenticate, requireRole("ADMIN")],
    schema: {
      ...apiResponse(MfaSetupResponseSchema),
      summary: "Setup MFA (ADMIN only)",
      description: "Generates TOTP secret, otpauth URL and QR code data URL.",
      security: [{ bearerAuth: [] }],
    },
    handler: controller.setupMfa,
  });
}
