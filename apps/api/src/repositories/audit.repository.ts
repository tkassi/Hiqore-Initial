import { auditLog } from "@hiqore/db";
import { desc, eq } from "drizzle-orm";
import { buildAuditPayload, computeHashChain } from "../utils/audit.js";
import { BaseRepository } from "./base.repository.js";

export interface LoginAuditEntry {
  tenantId: string;
  userId?: string;
  email: string;
  success: boolean;
  ipAddress: string;
  userAgent: string;
  deviceFingerprint: string;
  userRole?: string;
  sessionId?: string;
  failureReason?: string;
}

export interface EntityAuditEntry {
  tenantId: string;
  tableName: string;
  recordId: string;
  action: "INSERT" | "UPDATE" | "DELETE";
  beforeJson?: Record<string, unknown> | null;
  afterJson?: Record<string, unknown> | null;
  diffJson?: Record<string, unknown> | null;
  userId: string;
  userRole: string;
  ipAddress?: string;
  sessionId?: string;
}

export class AuditRepository extends BaseRepository {
  async getLastHashChain(tenantId: string): Promise<string | null> {
    return this.withTenant(tenantId, async () => {
      const [last] = await this.db
        .select({ hashChain: auditLog.hashChain })
        .from(auditLog)
        .where(eq(auditLog.tenantId, tenantId))
        .orderBy(desc(auditLog.logId))
        .limit(1);
      return last?.hashChain ?? null;
    });
  }

  async logLoginAttempt(entry: LoginAuditEntry): Promise<void> {
    await this.withTenant(entry.tenantId, async () => {
      const timestamp = new Date().toISOString();
      const recordId = entry.userId ?? entry.email;
      const action = entry.success ? "LOGIN_SUCCESS" : "LOGIN_FAILURE";

      const afterJson = {
        email: entry.email,
        success: entry.success,
        ipAddress: entry.ipAddress,
        userAgent: entry.userAgent,
        deviceFingerprint: entry.deviceFingerprint,
        failureReason: entry.failureReason,
      };

      const payload = buildAuditPayload(
        "auth_login",
        recordId,
        action,
        entry.tenantId,
        entry.userId ?? "anonymous",
        timestamp,
      );

      const previousHash = await this.getLastHashChain(entry.tenantId);
      const hashChain = computeHashChain(previousHash, payload);

      await this.db.insert(auditLog).values({
        tableName: "auth_login",
        recordId,
        action,
        afterJson,
        userId: entry.userId ?? null,
        userRole: entry.userRole,
        ipAddress: entry.ipAddress,
        sessionId: entry.sessionId,
        tenantId: entry.tenantId,
        hashChain,
      });
    });
  }

  async recordEntityChange(entry: EntityAuditEntry): Promise<void> {
    await this.withTenant(entry.tenantId, async () => {
      const timestamp = new Date().toISOString();
      const payload = buildAuditPayload(
        entry.tableName,
        entry.recordId,
        entry.action,
        entry.tenantId,
        entry.userId,
        timestamp,
      );
      const previousHash = await this.getLastHashChain(entry.tenantId);
      const hashChain = computeHashChain(previousHash, payload);

      await this.db.insert(auditLog).values({
        tableName: entry.tableName,
        recordId: entry.recordId,
        action: entry.action,
        beforeJson: entry.beforeJson ?? null,
        afterJson: entry.afterJson ?? null,
        diffJson: entry.diffJson ?? null,
        userId: entry.userId,
        userRole: entry.userRole,
        ipAddress: entry.ipAddress,
        sessionId: entry.sessionId,
        tenantId: entry.tenantId,
        hashChain,
      });
    });
  }
}
