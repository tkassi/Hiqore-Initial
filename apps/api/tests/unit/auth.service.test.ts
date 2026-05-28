import { createHash } from "node:crypto";
import { jwtVerify } from "jose";
import { authenticator } from "otplib";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadJwtKeys } from "../../src/config/auth.js";
import type { Env } from "../../src/config/env.js";
import { hashPassword } from "../../src/lib/argon2.js";
import type { AuditRepository } from "../../src/repositories/audit.repository.js";
import type { AuthRepository } from "../../src/repositories/auth.repository.js";
import { AuthService } from "../../src/services/auth.service.js";
import { applyTestEnvOverrides } from "../helpers/jwt-keys.js";

applyTestEnvOverrides();

const MFA_SECRET = "JBSWY3DPEHPK3PXP";

const testEnv: Env = {
  NODE_ENV: "test",
  PORT: 3000,
  HOST: "0.0.0.0",
  LOG_LEVEL: "error",
  DATABASE_URL: process.env.DATABASE_URL!,
  REDIS_URL: process.env.REDIS_URL!,
  JWT_PRIVATE_KEY: process.env.JWT_PRIVATE_KEY!,
  JWT_PUBLIC_KEY: process.env.JWT_PUBLIC_KEY!,
  JWT_ACCESS_TTL: "15m",
  JWT_REFRESH_TTL: "7d",
  CORS_ORIGIN: "http://localhost:5173",
  RATE_LIMIT_MAX: 1000,
  RATE_LIMIT_WINDOW_MS: 60000,
};

const ctx = { ipAddress: "127.0.0.1", userAgent: "vitest" };

function createUser(overrides: Record<string, unknown> = {}) {
  return {
    id: "user-admin-1",
    email: "admin@hiqore.com",
    passwordHash: "",
    firstName: "Admin",
    lastName: "Test",
    role: "ADMIN" as const,
    tenantId: "tenant-demo-1",
    employeeId: null,
    mfaSecret: MFA_SECRET,
    refreshTokenHash: null as string | null,
    isActive: true,
    ...overrides,
  };
}

describe("AuthService", () => {
  let authRepo: AuthRepository;
  let auditRepo: AuditRepository;
  let service: AuthService;
  let keys: Awaited<ReturnType<typeof loadJwtKeys>>;

  beforeEach(async () => {
    keys = await loadJwtKeys(testEnv);
    authRepo = {
      findByEmail: vi.fn(),
      findById: vi.fn(),
      findByIdGlobal: vi.fn(),
      updateRefreshToken: vi.fn().mockResolvedValue(undefined),
      updateLastLogin: vi.fn().mockResolvedValue(undefined),
      updateMfaSecret: vi.fn().mockResolvedValue(undefined),
      getPublicProfile: vi.fn(),
    } as unknown as AuthRepository;

    auditRepo = {
      logLoginAttempt: vi.fn().mockResolvedValue(undefined),
    } as unknown as AuditRepository;

    service = new AuthService(authRepo, auditRepo, keys, testEnv);
  });

  it("hashes and verifies passwords with argon2id", async () => {
    const hash = await hashPassword("password123");
    expect(hash.startsWith("$argon2id$")).toBe(true);

    const user = createUser({ passwordHash: hash, mfaSecret: null, role: "RH_GESTIONNAIRE" });
    vi.mocked(authRepo.findByEmail).mockResolvedValue(user);

    const result = await service.login(
      { email: "rh1@hiqore.com", password: "password123" },
      ctx,
    );

    expect(result.requiresMfa).toBe(false);
    expect("accessToken" in result).toBe(true);
  });

  it("generates JWT access and refresh tokens with correct claims", async () => {
    const hash = await hashPassword("password123");
    const user = createUser({ passwordHash: hash, mfaSecret: null, role: "RH_GESTIONNAIRE" });

    const tokens = await service.generateTokens(user);

    expect(tokens.tokenType).toBe("Bearer");
    expect(tokens.expiresIn).toBe("15m");

    const access = await jwtVerify(tokens.accessToken, keys.publicKey);
    expect(access.payload["type"]).toBe("access");
    expect(access.payload["tenantId"]).toBe("tenant-demo-1");
    expect(access.payload["role"]).toBe("RH_GESTIONNAIRE");
    expect(access.payload.sub).toBe(user.id);

    const refresh = await jwtVerify(tokens.refreshToken, keys.publicKey);
    expect(refresh.payload["type"]).toBe("refresh");
    expect(typeof refresh.payload["jti"]).toBe("string");
    expect(authRepo.updateRefreshToken).toHaveBeenCalledOnce();
  });

  it("requires MFA for ADMIN and returns temp token", async () => {
    const hash = await hashPassword("password123");
    const user = createUser({ passwordHash: hash });
    vi.mocked(authRepo.findByEmail).mockResolvedValue(user);

    const result = await service.login(
      { email: "admin@hiqore.com", password: "password123" },
      ctx,
    );

    expect(result.requiresMfa).toBe(true);
    expect(result.tempToken).toBeTruthy();

    const temp = await jwtVerify(result.tempToken, keys.publicKey);
    expect(temp.payload["type"]).toBe("mfa_temp");
  });

  it("verifies MFA TOTP and issues tokens", async () => {
    const hash = await hashPassword("password123");
    const user = createUser({ passwordHash: hash });
    vi.mocked(authRepo.findByEmail).mockResolvedValue(user);

    const login = await service.login(
      { email: "admin@hiqore.com", password: "password123" },
      ctx,
    );
    if (!login.requiresMfa) throw new Error("Expected MFA");

    vi.mocked(authRepo.findById).mockResolvedValue(user);
    const code = authenticator.generate(MFA_SECRET);

    const result = await service.verifyMfa({ tempToken: login.tempToken, code }, ctx);

    expect(result.accessToken).toBeTruthy();
    expect(result.refreshToken).toBeTruthy();
    expect(result.user.email).toBe("admin@hiqore.com");
  });

  it("rotates refresh token and revokes previous jti", async () => {
    const hash = await hashPassword("password123");
    const user = createUser({ passwordHash: hash, mfaSecret: null, role: "RH_GESTIONNAIRE" });
    vi.mocked(authRepo.findByEmail).mockResolvedValue(user);

    const first = await service.login(
      { email: "rh1@hiqore.com", password: "password123" },
      ctx,
    );
    if (first.requiresMfa) throw new Error("Unexpected MFA");

    const refreshPayload = await jwtVerify(first.refreshToken, keys.publicKey);
    const jti = refreshPayload.payload["jti"] as string;
    const jtiHash = createHash("sha256").update(jti).digest("hex");

    vi.mocked(authRepo.findByIdGlobal).mockResolvedValue({ ...user, refreshTokenHash: jtiHash });

    const rotated = await service.refreshToken(first.refreshToken);
    expect(rotated.accessToken).toBeTruthy();
    expect(rotated.refreshToken).not.toBe(first.refreshToken);
    expect(authRepo.updateRefreshToken).toHaveBeenCalledTimes(2);
  });

  it("rejects revoked refresh token", async () => {
    const hash = await hashPassword("password123");
    const user = createUser({ passwordHash: hash, mfaSecret: null, role: "RH_GESTIONNAIRE" });
    const tokens = await service.generateTokens(user);

    vi.mocked(authRepo.findByIdGlobal).mockResolvedValue({
      ...user,
      refreshTokenHash: "revoked-hash",
    });

    await expect(service.refreshToken(tokens.refreshToken)).rejects.toMatchObject({
      statusCode: 401,
    });
  });

  it("logout revokes refresh token hash in database", async () => {
    const user = createUser({ mfaSecret: null, role: "RH_GESTIONNAIRE" });
    const tokens = await service.generateTokens(user);
    const refreshPayload = await jwtVerify(tokens.refreshToken, keys.publicKey);
    const jtiHash = createHash("sha256")
      .update(refreshPayload.payload["jti"] as string)
      .digest("hex");

    vi.mocked(authRepo.findByIdGlobal).mockResolvedValue({
      ...user,
      refreshTokenHash: jtiHash,
    });

    const result = await service.logout(tokens.refreshToken);
    expect(result.loggedOut).toBe(true);
    expect(authRepo.updateRefreshToken).toHaveBeenCalledWith(user.id, user.tenantId, null);
  });
});
