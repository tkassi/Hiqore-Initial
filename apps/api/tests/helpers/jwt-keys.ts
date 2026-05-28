import { generateKeyPairSync } from "node:crypto";

let cachedKeys: { privateKey: string; publicKey: string } | null = null;

export function getTestJwtPemKeys(): { privateKey: string; publicKey: string } {
  if (cachedKeys) return cachedKeys;

  const { privateKey, publicKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
  });

  cachedKeys = {
    privateKey: privateKey.export({ type: "pkcs8", format: "pem" }) as string,
    publicKey: publicKey.export({ type: "spki", format: "pem" }) as string,
  };

  return cachedKeys;
}

export function applyTestEnvOverrides(overrides: Record<string, string> = {}): void {
  const keys = getTestJwtPemKeys();
  process.env.JWT_PRIVATE_KEY = keys.privateKey;
  process.env.JWT_PUBLIC_KEY = keys.publicKey;
  process.env.JWT_ACCESS_TTL = "15m";
  process.env.JWT_REFRESH_TTL = "7d";
  process.env.DATABASE_URL =
    process.env.DATABASE_URL ?? "postgresql://hiqore:hiqore@localhost:5432/hiqore";
  process.env.REDIS_URL = process.env.REDIS_URL ?? "redis://localhost:6379";
  process.env.CORS_ORIGIN = "http://localhost:5173";
  process.env.LOG_LEVEL = "error";
  process.env.RATE_LIMIT_MAX = "1000";
  process.env.RATE_LIMIT_WINDOW_MS = "60000";

  for (const [key, value] of Object.entries(overrides)) {
    process.env[key] = value;
  }
}
