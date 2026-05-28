import type {
  EmployeeCreateInput,
  EmployeeListQuery,
  EmployeeUpdateInput,
} from "@hiqore/shared-types";
import type { EmployeeRepository } from "../repositories/employee.repository.js";
import type { AuditContext } from "./audit-trail.service.js";
import { AuditTrailService } from "./audit-trail.service.js";
import type { DashboardService } from "./dashboard.service.js";

export class EmployeeService {
  constructor(
    private readonly employeeRepo: EmployeeRepository,
    private readonly auditTrail: AuditTrailService,
    private readonly dashboardService: DashboardService,
  ) {}

  async findMany(tenantId: string, query: EmployeeListQuery) {
    const { items, total } = await this.employeeRepo.findMany({
      tenantId,
      page: query.page,
      pageSize: query.pageSize,
      sort: query.sort,
      search: query.search,
      status: query.status,
      departmentId: query.departmentId,
      ctrTypeId: query.ctrTypeId,
    });
    return {
      items,
      meta: { page: query.page, pageSize: query.pageSize, total },
    };
  }

  async getById(employeeId: string, tenantId: string) {
    const detail = await this.employeeRepo.findById(employeeId, tenantId);
    if (!detail) {
      throw Object.assign(new Error("Employee not found"), { statusCode: 404 });
    }
    return detail;
  }

  async create(data: EmployeeCreateInput, tenantId: string, audit: AuditContext) {
    if (data.emailWork) {
      const emailTaken = await this.employeeRepo.emailExistsInTenant(data.emailWork, tenantId);
      if (emailTaken) {
        throw Object.assign(new Error("Email already used in this tenant"), { statusCode: 409 });
      }
    }

    const employeeNumber = await this.employeeRepo.nextEmployeeNumber(tenantId);
    const [created] = await this.employeeRepo.create(data, tenantId, audit.userId, employeeNumber);
    if (!created) {
      throw Object.assign(new Error("Failed to create employee"), { statusCode: 500 });
    }

    await this.auditTrail.recordInsert(
      audit,
      "sal_identity",
      created.employeeId,
      AuditTrailService.serializeRow(created as unknown as Record<string, unknown>),
    );

    // Invalidate dashboard cache when new employee is created
    await this.dashboardService.invalidateDashboardCache(tenantId);

    return created;
  }

  async update(
    employeeId: string,
    data: EmployeeUpdateInput,
    tenantId: string,
    audit: AuditContext,
  ) {
    const beforeDetail = await this.employeeRepo.findById(employeeId, tenantId);
    if (!beforeDetail) {
      throw Object.assign(new Error("Employee not found"), { statusCode: 404 });
    }

    if (data.emailWork) {
      const emailTaken = await this.employeeRepo.emailExistsInTenant(
        data.emailWork,
        tenantId,
        employeeId,
      );
      if (emailTaken) {
        throw Object.assign(new Error("Email already used in this tenant"), { statusCode: 409 });
      }
    }

    const [updated] = await this.employeeRepo.update(employeeId, data, tenantId, audit.userId);
    if (!updated) {
      throw Object.assign(new Error("Employee not found"), { statusCode: 404 });
    }

    await this.auditTrail.recordUpdate(
      audit,
      "sal_identity",
      employeeId,
      AuditTrailService.serializeRow(beforeDetail.employee as unknown as Record<string, unknown>),
      AuditTrailService.serializeRow(updated as unknown as Record<string, unknown>),
    );

    // Invalidate dashboard cache when employee is updated
    await this.dashboardService.invalidateDashboardCache(tenantId);

    return updated;
  }

  async softDelete(employeeId: string, tenantId: string, audit: AuditContext) {
    const beforeDetail = await this.employeeRepo.findById(employeeId, tenantId);
    if (!beforeDetail) {
      throw Object.assign(new Error("Employee not found"), { statusCode: 404 });
    }

    const deleted = await this.employeeRepo.softDelete(employeeId, tenantId, audit.userId);
    if (!deleted) {
      throw Object.assign(new Error("Employee not found"), { statusCode: 404 });
    }

    await this.auditTrail.recordDelete(
      audit,
      "sal_identity",
      employeeId,
      AuditTrailService.serializeRow(beforeDetail.employee as unknown as Record<string, unknown>),
    );

    // Invalidate dashboard cache when employee is deleted
    await this.dashboardService.invalidateDashboardCache(tenantId);

    return deleted;
  }
}
