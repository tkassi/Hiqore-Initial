import {
  ContractCreateSchema,
  ContractUpdateSchema,
  EmployeeCreateSchema,
  EmployeeDetailResponseSchema,
  EmployeeUpdateSchema,
  SituationCreateSchema,
  SituationResponseSchema,
} from "@hiqore/shared-types";
import type { FastifyInstance } from "fastify";
import type { RhController } from "../controllers/rh.controller.js";
import { zodBody, zodResponse } from "../lib/zod-openapi.js";
import { requirePermission } from "../middleware/rbac.js";

const secured = (tags: string[]) => ({
  tags,
  security: [{ bearerAuth: [] }] as const,
});

export async function rhRoutes(app: FastifyInstance, controller: RhController) {
  app.get("/salaries", {
    preHandler: requirePermission("employee:read"),
    schema: {
      ...secured(["RH"]),
      summary: "List employees (paginated, filterable, full-text search)",
    },
    handler: controller.listSalaries,
  });

  app.get("/salaries/:id", {
    preHandler: requirePermission("employee:read"),
    schema: {
      ...secured(["RH"]),
      summary: "Get employee with contracts and situations",
      response: zodResponse(EmployeeDetailResponseSchema),
    },
    handler: controller.getSalary,
  });

  app.post("/salaries", {
    preHandler: requirePermission("employee:write"),
    schema: {
      ...secured(["RH"]),
      summary: "Create employee (auto employee number)",
      body: zodBody(EmployeeCreateSchema),
    },
    handler: controller.createSalary,
  });

  app.put("/salaries/:id", {
    preHandler: requirePermission("employee:write"),
    schema: {
      ...secured(["RH"]),
      summary: "Update employee",
      body: zodBody(EmployeeUpdateSchema),
    },
    handler: controller.updateSalary,
  });

  app.delete("/salaries/:id", {
    preHandler: requirePermission("employee:write"),
    schema: {
      ...secured(["RH"]),
      summary: "Soft delete employee (status LEFT, terminate active contracts)",
    },
    handler: controller.deleteSalary,
  });

  app.get("/salaries/:id/contracts", {
    preHandler: requirePermission("contract:read"),
    schema: { ...secured(["RH"]), summary: "List contracts for employee" },
    handler: controller.listEmployeeContracts,
  });

  app.post("/contracts", {
    preHandler: requirePermission("contract:write"),
    schema: {
      ...secured(["RH"]),
      summary: "Create contract (SMIC validation, overlap check, workflow trigger)",
      body: zodBody(ContractCreateSchema),
    },
    handler: controller.createContract,
  });

  app.put("/contracts/:id", {
    preHandler: requirePermission("contract:write"),
    schema: {
      ...secured(["RH"]),
      summary: "Update contract",
      body: zodBody(ContractUpdateSchema),
    },
    handler: controller.updateContract,
  });

  app.get("/contracts/:id/situations", {
    preHandler: requirePermission("situation:read"),
    schema: { ...secured(["RH"]), summary: "List situations for contract (SCD2 history)" },
    handler: controller.listContractSituations,
  });

  app.post("/contracts/:id/situations", {
    preHandler: requirePermission("situation:write"),
    schema: {
      ...secured(["RH"]),
      summary: "Create situation with SCD2",
      body: zodBody(SituationCreateSchema),
      response: zodResponse(SituationResponseSchema),
    },
    handler: controller.createContractSituation,
  });

  app.get("/contracts/:id/situations/current", {
    preHandler: requirePermission("situation:read"),
    schema: {
      ...secured(["RH"]),
      summary: "Get current situation for contract",
      response: zodResponse(SituationResponseSchema),
    },
    handler: controller.getCurrentSituation,
  });
}
