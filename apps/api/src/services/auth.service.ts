import { createHash, randomUUID } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { authenticator } from "otplib";
import QRCode from "qrcode";
import type { JwtKeys } from "../config/auth.js";
import type { Env } from "../config/env.js";
import { verifyPassword } from "../lib/argon2.js";
import type { AuditRepository } from "../repositories/audit.repository.js";
import type { AuthRepository } from "../repositories/auth.repository.js";
import type { LoginInput, MfaVerifyInput, RefreshInput } from "@hiqore/shared-types";
import type { UserRole } from "../types/fastify.js";
import { t } from "../utils/i18n.js";

const MFA_REQUIRED_ROLES: UserRole[] = ["ADMIN", "DRH"];

export interface AuthRequestContext {
  ipAddress: string;
  userAgent: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
  tokenType: "Bearer";
}

type DbUser = NonNullable<Awaited<ReturnType<AuthRepository["findByEmail"]>>>;

export class AuthService {
  constructor(
    private readonly authRepo: AuthRepository,
    private readonly auditRepo: AuditRepository,
    private readonly keys: JwtKeys,
    private readonly env: Env,
  ) {}

  async login(input: LoginInput, ctx: AuthRequestContext) {
    const user = await this.authRepo.findByEmail(input.email);
    const tenantId = user?.tenantId ?? input.tenantId ?? "unknown";

    if (!user || !user.isActive) {
      if (tenantId !== "unknown") {
        await this.auditLoginFailure(input.email, tenantId, ctx, "invalid_credentials");
      }
      throw Object.assign(new Error(t("auth.invalid_credentials")), { statusCode: 401 });
    }

    const valid = await verifyPassword(user.passwordHash, input.password);
    if (!valid) {
      await this.auditLoginFailure(input.email, user.tenantId, ctx, "invalid_credentials", user);
      throw Object.assign(new Error(t("auth.invalid_credentials")), { statusCode: 401 });
    }

    if (this.requiresMfa(user)) {
      const tempToken = await this.signTempToken(user.id, user.tenantId);
      await this.auditRepo.logLoginAttempt({
        tenantId: user.tenantId,
        userId: user.id,
        email: user.email,
        success: false,
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
        deviceFingerprint: this.deviceFingerprint(ctx.userAgent),
        userRole: user.role,
        failureReason: "mfa_pending",
      });
      return { requiresMfa: true as const, tempToken };
    }

    const tokens = await this.generateTokens(user);
    await this.auditRepo.logLoginAttempt({
      tenantId: user.tenantId,
      userId: user.id,
      email: user.email,
      success: true,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
      deviceFingerprint: this.deviceFingerprint(ctx.userAgent),
      userRole: user.role,
    });
    return {
      requiresMfa: false as const,
      ...tokens,
      user: this.toPublicUser(user),
    };
  }

  async verifyMfa(input: MfaVerifyInput, ctx: AuthRequestContext) {
    const payload = await this.verifyTempToken(input.tempToken);
    const user = await this.authRepo.findById(payload.sub, payload.tenantId);

    if (!user?.mfaSecret) {
      await this.auditLoginFailure("unknown", payload.tenantId, ctx, "mfa_invalid");
      throw Object.assign(new Error(t("auth.mfa_invalid")), { statusCode: 401 });
    }

    const valid = authenticator.verify({
      token: input.code,
      secret: user.mfaSecret,
    });

    if (!valid) {
      await this.auditLoginFailure(user.email, user.tenantId, ctx, "mfa_invalid", user);
      throw Object.assign(new Error(t("auth.mfa_invalid")), { statusCode: 401 });
    }

    const tokens = await this.generateTokens(user);
    await this.auditRepo.logLoginAttempt({
      tenantId: user.tenantId,
      userId: user.id,
      email: user.email,
      success: true,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
      deviceFingerprint: this.deviceFingerprint(ctx.userAgent),
      userRole: user.role,
    });

    return {
      ...tokens,
      user: this.toPublicUser(user),
    };
  }

  async generateTokens(user: DbUser): Promise<TokenPair> {
    const accessToken = await new SignJWT({
      email: user.email,
      role: user.role,
      tenantId: user.tenantId,
      employeeId: user.employeeId,
      type: "access",
    })
      .setProtectedHeader({ alg: "RS256" })
      .setSubject(user.id)
      .setIssuedAt()
      .setExpirationTime(this.env.JWT_ACCESS_TTL)
      .sign(this.keys.privateKey);

    const jti = randomUUID();
    const refreshToken = await new SignJWT({
      type: "refresh",
      jti,
    })
      .setProtectedHeader({ alg: "RS256" })
      .setSubject(user.id)
      .setIssuedAt()
      .setExpirationTime(this.env.JWT_REFRESH_TTL)
      .sign(this.keys.privateKey);

    await this.authRepo.updateRefreshToken(user.id, user.tenantId, this.hashJti(jti));
    await this.authRepo.updateLastLogin(user.id, user.tenantId);

    return {
      accessToken,
      refreshToken,
      expiresIn: this.env.JWT_ACCESS_TTL,
      tokenType: "Bearer",
    };
  }

  async refreshToken(refreshTokenString: RefreshInput["refreshToken"]) {
    let payload: Awaited<ReturnType<typeof jwtVerify>>["payload"];
    try {
      const verified = await jwtVerify(refreshTokenString, this.keys.publicKey, {
        algorithms: ["RS256"],
      });
      payload = verified.payload;
    } catch {
      throw Object.assign(new Error("Invalid refresh token"), { statusCode: 401 });
    }

    if (payload["type"] !== "refresh" || typeof payload.sub !== "string") {
      throw Object.assign(new Error("Invalid refresh token"), { statusCode: 401 });
    }

    const jti = payload["jti"];
    if (typeof jti !== "string") {
      throw Object.assign(new Error("Invalid refresh token"), { statusCode: 401 });
    }

    const user = await this.authRepo.findByIdGlobal(payload.sub);
    if (!user) {
      throw Object.assign(new Error("Invalid refresh token"), { statusCode: 401 });
    }

    const jtiHash = this.hashJti(jti);
    if (!user.refreshTokenHash || user.refreshTokenHash !== jtiHash) {
      throw Object.assign(new Error("Refresh token revoked"), { statusCode: 401 });
    }

    return this.generateTokens(user);
  }

  async logout(refreshTokenString: string) {
    let payload: Awaited<ReturnType<typeof jwtVerify>>["payload"];
    try {
      const verified = await jwtVerify(refreshTokenString, this.keys.publicKey, {
        algorithms: ["RS256"],
      });
      payload = verified.payload;
    } catch {
      throw Object.assign(new Error("Invalid refresh token"), { statusCode: 401 });
    }

    if (payload["type"] !== "refresh" || typeof payload.sub !== "string") {
      throw Object.assign(new Error("Invalid refresh token"), { statusCode: 401 });
    }

    const user = await this.authRepo.findByIdGlobal(payload.sub);
    if (!user) {
      return { loggedOut: true };
    }

    const jti = payload["jti"];
    if (typeof jti === "string") {
      const jtiHash = this.hashJti(jti);
      if (user.refreshTokenHash === jtiHash) {
        await this.authRepo.updateRefreshToken(user.id, user.tenantId, null);
      }
    }

    return { loggedOut: true };
  }

  async getProfile(userId: string, tenantId: string) {
    const profile = await this.authRepo.getPublicProfile(userId, tenantId);
    if (!profile) {
      throw Object.assign(new Error("User not found"), { statusCode: 404 });
    }
    return profile;
  }

  async setupMfa(userId: string, tenantId: string, email: string) {
    const secret = authenticator.generateSecret();
    const otpauthUrl = authenticator.keyuri(email, "HiQoRe Banking", secret);
    const qrCodeDataUrl = await QRCode.toDataURL(otpauthUrl);

    await this.authRepo.updateMfaSecret(userId, tenantId, secret);

    return { secret, otpauthUrl, qrCodeDataUrl };
  }

  private requiresMfa(user: DbUser): boolean {
    return (
      MFA_REQUIRED_ROLES.includes(user.role as UserRole) || Boolean(user.mfaSecret)
    );
  }

  private hashJti(jti: string): string {
    return createHash("sha256").update(jti).digest("hex");
  }

  private deviceFingerprint(userAgent: string): string {
    return createHash("sha256").update(userAgent || "unknown").digest("hex");
  }

  private toPublicUser(user: DbUser) {
    return {
      id: user.id,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId,
    };
  }

  private async signTempToken(userId: string, tenantId: string) {
    return new SignJWT({ tenantId, type: "mfa_temp" })
      .setProtectedHeader({ alg: "RS256" })
      .setSubject(userId)
      .setIssuedAt()
      .setExpirationTime("5m")
      .sign(this.keys.privateKey);
  }

  private async verifyTempToken(token: string) {
    const { payload } = await jwtVerify(token, this.keys.publicKey, {
      algorithms: ["RS256"],
    });
    if (payload["type"] !== "mfa_temp" || typeof payload.sub !== "string") {
      throw Object.assign(new Error("Invalid MFA token"), { statusCode: 401 });
    }
    const tenantId = payload["tenantId"];
    if (typeof tenantId !== "string") {
      throw Object.assign(new Error("Invalid MFA token"), { statusCode: 401 });
    }
    return { sub: payload.sub, tenantId };
  }

  private async auditLoginFailure(
    email: string,
    tenantId: string,
    ctx: AuthRequestContext,
    reason: string,
    user?: DbUser,
  ) {
    await this.auditRepo.logLoginAttempt({
      tenantId: tenantId === "unknown" && user ? user.tenantId : tenantId,
      userId: user?.id,
      email,
      success: false,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
      deviceFingerprint: this.deviceFingerprint(ctx.userAgent),
      userRole: user?.role,
      failureReason: reason,
    });
  }
}
