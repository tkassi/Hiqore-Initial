import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ContractRepository } from "../../src/repositories/contract.repository.js";
import type { SituationRepository } from "../../src/repositories/situation.repository.js";
import type { CustomFieldsService } from "../../src/services/custom-fields.service.js";
import type { DashboardService } from "../../src/services/dashboard.service.js";
import { SituationService } from "../../src/services/situation.service.js";
import { auditContext, createAuditTrailMock } from "../helpers/mocks.js";

describe("SituationService (SCD2)", () => {
  let situationRepo: SituationRepository;
  let contractRepo: ContractRepository;
  let customFieldsService: CustomFieldsService;
  let dashboardService: DashboardService;
  let service: SituationService;

  const contract = {
    contractId: "ctr-1",
    employeeId: "emp-1",
    startDate: "2022-01-15",
    seniorityDate: "2022-01-15",
    baseSalary: "4000.00",
    tenantId: "tenant-demo-1",
  };

  const currentSituation = {
    sitId: "sit-v1",
    ctrId: "ctr-1",
    employeeId: "emp-1",
    effectiveDate: "2022-01-15",
    endDate: null,
    version: 1,
    isCurrent: true,
    baseSalary: "4000.00",
    departmentId: "IT",
    statusId: "ACTIVE",
    tenantId: "tenant-demo-1",
  };

  const newSituation = {
    ...currentSituation,
    sitId: "sit-v2",
    effectiveDate: "2025-06-01",
    version: 2,
    baseSalary: "4500.00",
    isCurrent: true,
  };

  const historyCtx = {
    userId: auditContext.userId,
    userRole: auditContext.userRole,
  };

  beforeEach(() => {
    situationRepo = {
      findByContractId: vi.fn(),
      findCurrentByContractId: vi.fn(),
      createWithSCD2: vi.fn().mockResolvedValue(newSituation),
      updateCurrent: vi.fn().mockResolvedValue(newSituation),
    } as unknown as SituationRepository;

    contractRepo = {
      findById: vi.fn().mockResolvedValue(contract),
    } as unknown as ContractRepository;

    customFieldsService = {
      validateCustomFields: vi.fn().mockResolvedValue({}),
    } as unknown as CustomFieldsService;

    dashboardService = {
      invalidateDashboardCache: vi.fn().mockResolvedValue(undefined),
    } as unknown as DashboardService;

    service = new SituationService(
      situationRepo,
      contractRepo,
      customFieldsService,
      createAuditTrailMock(),
      dashboardService,
    );
  });

  it("creates first situation with version 1 when none exists", async () => {
    vi.mocked(situationRepo.findCurrentByContractId).mockResolvedValue(undefined);

    const created = await service.create(
      "ctr-1",
      { effectiveDate: "2022-01-15", baseSalary: "4000.00", statusId: "ACTIVE" },
      "tenant-demo-1",
      auditContext,
      historyCtx,
    );

    expect(situationRepo.createWithSCD2).toHaveBeenCalledWith(
      "ctr-1",
      "emp-1",
      expect.objectContaining({ effectiveDate: "2022-01-15" }),
      expect.objectContaining({ version: 1 }),
      "tenant-demo-1",
      auditContext.userId,
      historyCtx,
    );
    expect(created.version).toBe(2);
  });

  it("increments version and delegates SCD2 close+insert on new situation", async () => {
    vi.mocked(situationRepo.findCurrentByContractId).mockResolvedValue(currentSituation);

    await service.create(
      "ctr-1",
      { effectiveDate: "2025-06-01", baseSalary: "4500.00", statusId: "ACTIVE" },
      "tenant-demo-1",
      auditContext,
      historyCtx,
    );

    expect(situationRepo.createWithSCD2).toHaveBeenCalledWith(
      "ctr-1",
      "emp-1",
      expect.objectContaining({ effectiveDate: "2025-06-01", baseSalary: "4500.00" }),
      expect.objectContaining({ version: 2 }),
      "tenant-demo-1",
      auditContext.userId,
      historyCtx,
    );
  });

  it("returns current situation", async () => {
    vi.mocked(situationRepo.findCurrentByContractId).mockResolvedValue(currentSituation);

    const current = await service.getCurrent("ctr-1", "tenant-demo-1");
    expect(current.isCurrent).toBe(true);
    expect(current.version).toBe(1);
  });

  it("lists situation history for contract", async () => {
    vi.mocked(situationRepo.findByContractId).mockResolvedValue([
      newSituation,
      { ...currentSituation, isCurrent: false, endDate: "2025-05-31" },
    ]);

    const history = await service.listByContract("ctr-1", "tenant-demo-1");
    expect(history).toHaveLength(2);
  });

  it("updateCurrent creates new SCD2 version via repository", async () => {
    vi.mocked(situationRepo.findCurrentByContractId).mockResolvedValue(currentSituation);

    await service.updateCurrent(
      "ctr-1",
      { baseSalary: "4800.00", effectiveDate: "2025-09-01" },
      "tenant-demo-1",
      auditContext,
      historyCtx,
    );

    expect(situationRepo.updateCurrent).toHaveBeenCalled();
  });

  it("throws 404 when contract not found", async () => {
    vi.mocked(contractRepo.findById).mockResolvedValue(null);

    await expect(
      service.create(
        "missing",
        { effectiveDate: "2025-06-01", statusId: "ACTIVE" },
        "tenant-demo-1",
        auditContext,
        historyCtx,
      ),
    ).rejects.toMatchObject({ statusCode: 404 });
  });
});
