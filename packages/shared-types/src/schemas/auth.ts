import { z } from "zod";

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  tenantId: z.string().min(1).optional(),
});

export const MfaVerifySchema = z.object({
  tempToken: z.string().min(1),
  code: z.string().length(6).regex(/^\d+$/),
});

export const RefreshSchema = z.object({
  refreshToken: z.string().min(1),
});

export const LogoutSchema = z.object({
  refreshToken: z.string().min(1),
});

export const AuthTokensResponseSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  expiresIn: z.string(),
  tokenType: z.literal("Bearer").default("Bearer"),
});

export const LoginResponseSchema = z.union([
  z.object({
    requiresMfa: z.literal(true),
    tempToken: z.string(),
  }),
  AuthTokensResponseSchema.extend({
    requiresMfa: z.literal(false).optional(),
    user: z.object({
      id: z.string().uuid(),
      email: z.string().email(),
      role: z.string(),
      tenantId: z.string(),
    }),
  }),
]);

export const UserProfileSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  firstName: z.string(),
  lastName: z.string(),
  role: z.string(),
  tenantId: z.string(),
  employeeId: z.string().uuid().nullable(),
  lastLogin: z.string().datetime().nullable(),
  isActive: z.boolean(),
});

export const MfaSetupResponseSchema = z.object({
  secret: z.string(),
  otpauthUrl: z.string().url(),
  qrCodeDataUrl: z.string(),
});

export type LoginInput = z.infer<typeof LoginSchema>;
export type MfaVerifyInput = z.infer<typeof MfaVerifySchema>;
export type RefreshInput = z.infer<typeof RefreshSchema>;
export type LogoutInput = z.infer<typeof LogoutSchema>;
