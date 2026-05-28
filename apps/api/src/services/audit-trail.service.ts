import type { UserRole } from "../types/fastify.js";
import { AuditRepository } from "../repositories/audit.repository.js";
import { computeDiff, rowToJson } from "../utils/diff.js";

export interface AuditContext {
  tenantId: string;
  userId: string;
  userRole: UserRole;
  ipAddress?: string;
  sessionId?: string;
}

export class AuditTrailService {
  constructor(private readonly auditRepo: AuditRepository) {}

  async recordInsert(
    ctx: AuditContext,
    tableName: string,
    recordId: string,
    after: Record<string, unknown>,
  ): Promise<void> {
    await this.auditRepo.recordEntityChange({
      ...ctx,
      tableName,
      recordId,
      action: "INSERT",
      afterJson: after,
    });
  }

  async recordUpdate(
    ctx: AuditContext,
    tableName: string,
    recordId: string,
    before: Record<string, unknown>,
    after: Record<string, unknown>,
  ): Promise<void> {
    await this.auditRepo.recordEntityChange({
      ...ctx,
      tableName,
      recordId,
      action: "UPDATE",
      beforeJson: before,
      afterJson: after,
      diffJson: computeDiff(before, after),
    });
  }

  async recordDelete(
    ctx: AuditContext,
    tableName: string,
    recordId: string,
    before: Record<string, unknown>,
  ): Promise<void> {
    await this.auditRepo.recordEntityChange({
      ...ctx,
      tableName,
      recordId,
      action: "DELETE",
      beforeJson: before,
    });
  }

  static serializeRow<T extends Record<string, unknown>>(row: T): Record<string, unknown> {
    return rowToJson(row);
  }
}
