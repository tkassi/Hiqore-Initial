import { importPKCS8, importSPKI, type KeyLike } from "jose";
import type { Env } from "./env.js";

export interface JwtKeys {
  privateKey: KeyLike;
  publicKey: KeyLike;
}

export async function loadJwtKeys(env: Env): Promise<JwtKeys> {
  const privateKey = await importPKCS8(env.JWT_PRIVATE_KEY, "RS256");
  const publicKey = await importSPKI(env.JWT_PUBLIC_KEY, "RS256");
  return { privateKey, publicKey };
}
