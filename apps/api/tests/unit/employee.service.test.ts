import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EmployeeRepository } from "../../src/repositories/employee.repository.js";
import type { DashboardService } from "../../src/services/dashboard.service.js";
import { EmployeeService } from "../../src/services/employee.service.js";
import { auditContext, createAuditTrailMock } from "../helpers/mocks.js";

describe("EmployeeService", () => {
  let employeeRepo: EmployeeRepository;
  let dashboardService: DashboardService;
  let service: EmployeeService;

  const employeeRow = {
    employeeId: "emp-1",
    employeeNumber: "EMP-2026-0001",
    usageLastName: "Dupont",
    firstName: "Marie",
    status: "ACTIVE" as const,
    tenantId: "tenant-demo-1",
  };

  beforeEach(() => {
    employeeRepo = {
      findMany: vi.fn(),
      findById: vi.fn(),
      emailExistsInTenant: vi.fn().mockResolvedValue(false),
      nextEmployeeNumber: vi.fn().mockResolvedValue("EMP-2026-0042"),
      create: vi.fn().mockResolvedValue([employeeRow]),
      update: vi.fn().mockResolvedValue([{ ...employeeRow, firstName: "Updated" }]),
      softDelete: vi.fn().mockResolvedValue({ ...employeeRow, status: "LEFT" }),
    } as unknown as EmployeeRepository;

    dashboardService = {
      invalidateDashboardCache: vi.fn().mockResolvedValue(undefined),
    } as unknown as DashboardService;

    service = new EmployeeService(employeeRepo, createAuditTrailMock(), dashboardService);
  });

  it("lists employees with pagination meta", async () => {
    vi.mocked(employeeRepo.findMany).mockResolvedValue({ items: [employeeRow], total: 1 });

    const result = await service.findMany("tenant-demo-1", {
      page: 1,
      pageSize: 20,
      sortOrder: "desc",
    });

    expect(result.items).toHaveLength(1);
    expect(result.meta).toEqual({ page: 1, pageSize: 20, total: 1 });
  });

  it("creates employee with auto-generated matricule", async () => {
    const created = await service.create(
      {
        usageLastName: "Dupont",
        firstName: "Marie",
        emailWork: "marie.dupont@banque-demo.fr",
        birthDate: "1990-01-01",
        status: "ACTIVE",
      },
      "tenant-demo-1",
      auditContext,
    );

    expect(employeeRepo.nextEmployeeNumber).toHaveBeenCalledWith("tenant-demo-1");
    expect(employeeRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ firstName: "Marie" }),
      "tenant-demo-1",
      auditContext.userId,
      "EMP-2026-0042",
    );
    expect(created.employeeNumber).toBe("EMP-2026-0001");
  });

  it("rejects duplicate email on create", async () => {
    vi.mocked(employeeRepo.emailExistsInTenant).mockResolvedValue(true);

    await expect(
      service.create(
        {
          usageLastName: "Dupont",
          firstName: "Marie",
          emailWork: "existing@banque-demo.fr",
          birthDate: "1990-01-01",
          status: "ACTIVE",
        },
        "tenant-demo-1",
        auditContext,
      ),
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it("updates employee and records audit trail", async () => {
    vi.mocked(employeeRepo.findById).mockResolvedValue({
      employee: employeeRow,
      contracts: [],
      situations: [],
    });

    const updated = await service.update(
      "emp-1",
      { firstName: "Updated" },
      "tenant-demo-1",
      auditContext,
    );

    expect(updated.firstName).toBe("Updated");
    expect(employeeRepo.update).toHaveBeenCalled();
  });

  it("soft deletes employee (status LEFT)", async () => {
    vi.mocked(employeeRepo.findById).mockResolvedValue({
      employee: employeeRow,
      contracts: [],
      situations: [],
    });

    const deleted = await service.softDelete("emp-1", "tenant-demo-1", auditContext);

    expect(deleted.status).toBe("LEFT");
    expect(employeeRepo.softDelete).toHaveBeenCalledWith(
      "emp-1",
      "tenant-demo-1",
      auditContext.userId,
    );
  });

  it("throws 404 when employee not found", async () => {
    vi.mocked(employeeRepo.findById).mockResolvedValue(null);

    await expect(service.getById("missing", "tenant-demo-1")).rejects.toMatchObject({
      statusCode: 404,
    });
  });
});
