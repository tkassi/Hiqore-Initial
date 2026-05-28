import {
  ContributionRateCreateSchema,
  PayslipCreateSchema,
  PayslipRulesReplaceSchema,
  PayslipSimulateSchema,
  PayslipUpdateSchema,
} from "@hiqore/shared-types";
import type { FastifyInstance } from "fastify";
import type { PaieController } from "../controllers/paie.controller.js";
import { zodBody } from "../lib/zod-openapi.js";
import { requirePermission } from "../middleware/rbac.js";

const secured = (tags: string[]) => ({
  tags,
  security: [{ bearerAuth: [] }] as const,
});

export async function paieRoutes(app: FastifyInstance, controller: PaieController) {
  app.get("/bulletins", {
    preHandler: requirePermission("payslip:read"),
    schema: { ...secured(["Paie"]), summary: "List payslips (paginated)" },
    handler: controller.listBulletins,
  });

  app.post("/bulletins/simulate", {
    preHandler: requirePermission("payslip:read"),
    schema: {
      ...secured(["Paie"]),
      summary: "Simulate payslip without persisting",
      body: zodBody(PayslipSimulateSchema),
    },
    handler: controller.simulateBulletin,
  });

  app.get("/bulletins/:id", {
    preHandler: requirePermission("payslip:read"),
    schema: { ...secured(["Paie"]), summary: "Get payslip by id" },
    handler: controller.getBulletin,
  });

  app.post("/bulletins", {
    preHandler: requirePermission("payslip:write"),
    schema: {
      ...secured(["Paie"]),
      summary: "Generate payslip via DSL engine",
      body: zodBody(PayslipCreateSchema),
    },
    handler: controller.createBulletin,
  });

  app.put("/bulletins/:id", {
    preHandler: requirePermission("payslip:write"),
    schema: {
      ...secured(["Paie"]),
      summary: "Update DRAFT payslip",
      body: zodBody(PayslipUpdateSchema),
    },
    handler: controller.updateBulletin,
  });

  app.post("/bulletins/:id/validate", {
    preHandler: requirePermission("payslip:write"),
    schema: { ...secured(["Paie"]), summary: "Validate payslip (DRAFT → VALIDATED)" },
    handler: controller.validateBulletin,
  });

  app.post("/bulletins/:id/send", {
    preHandler: requirePermission("payslip:write"),
    schema: { ...secured(["Paie"]), summary: "Send payslip (VALIDATED → SENT)" },
    handler: controller.sendBulletin,
  });

  app.post("/bulletins/:id/pay", {
    preHandler: requirePermission("payslip:write"),
    schema: { ...secured(["Paie"]), summary: "Mark payslip as paid" },
    handler: controller.payBulletin,
  });

  app.post("/bulletins/:id/regenerate", {
    preHandler: requirePermission("payslip:write"),
    schema: { ...secured(["Paie"]), summary: "Recalculate DRAFT payslip" },
    handler: controller.regenerateBulletin,
  });

  app.delete("/bulletins/:id", {
    preHandler: requirePermission("payslip:write"),
    schema: { ...secured(["Paie"]), summary: "Delete DRAFT payslip" },
    handler: controller.deleteBulletin,
  });

  app.get("/regles", {
    preHandler: requirePermission("payslip:read"),
    schema: { ...secured(["Paie"]), summary: "List active payslip rules by country" },
    handler: controller.listRules,
  });

  app.put("/regles", {
    preHandler: requirePermission("payslip:admin"),
    schema: {
      ...secured(["Paie"]),
      summary: "Replace payslip rules for country (admin)",
      body: zodBody(PayslipRulesReplaceSchema),
    },
    handler: controller.replaceRules,
  });

  app.get("/cotisations", {
    preHandler: requirePermission("payslip:read"),
    schema: { ...secured(["Paie"]), summary: "List contribution rates" },
    handler: controller.listContributions,
  });

  app.post("/cotisations", {
    preHandler: requirePermission("payslip:admin"),
    schema: {
      ...secured(["Paie"]),
      summary: "Add contribution rate (admin)",
      body: zodBody(ContributionRateCreateSchema),
    },
    handler: controller.createContribution,
  });

  app.get("/employees/:id/history", {
    preHandler: requirePermission("payslip:read"),
    schema: { ...secured(["Paie"]), summary: "Last 12 payslips for employee" },
    handler: controller.employeeHistory,
  });
}
