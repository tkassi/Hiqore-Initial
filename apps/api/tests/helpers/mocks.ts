import { vi } from "vitest";
import type { AuditTrailService } from "../../src/services/audit-trail.service.js";

export function createAuditTrailMock(): AuditTrailService {
  return {
    recordInsert: vi.fn().mockResolvedValue(undefined),
    recordUpdate: vi.fn().mockResolvedValue(undefined),
    recordDelete: vi.fn().mockResolvedValue(undefined),
  } as unknown as AuditTrailService;
}

export const auditContext = {
  userId: "user-1",
  userRole: "RH_GESTIONNAIRE" as const,
  tenantId: "tenant-demo-1",
  ipAddress: "127.0.0.1",
  sessionId: "test-session",
};
