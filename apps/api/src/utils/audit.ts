import { createHash } from "node:crypto";

export function computeHashChain(
  previousHash: string | null,
  payload: string,
): string {
  const input = `${previousHash ?? "GENESIS"}|${payload}`;
  return createHash("sha256").update(input).digest("hex");
}

export function buildAuditPayload(
  tableName: string,
  recordId: string,
  action: string,
  tenantId: string,
  userId: string,
  timestamp: string,
): string {
  return JSON.stringify({ tableName, recordId, action, tenantId, userId, timestamp });
}
