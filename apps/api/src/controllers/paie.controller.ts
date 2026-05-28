import type { FastifyReply, FastifyRequest } from "fastify";
import {
  ContributionRateCreateSchema,
  ContributionRateQuerySchema,
  PayslipCreateSchema,
  PayslipListQuerySchema,
  PayslipRulesQuerySchema,
  PayslipRulesReplaceSchema,
  PayslipSimulateSchema,
  PayslipUpdateSchema,
} from "@hiqore/shared-types";
import { auditContextFromRequest } from "../lib/request-context.js";
import type { PayslipService } from "../services/payslip.service.js";
import { successResponse } from "../types/api-response.js";

export class PaieController {
  constructor(private readonly payslipService: PayslipService) {}

  listBulletins = async (request: FastifyRequest, reply: FastifyReply) => {
    const query = PayslipListQuerySchema.parse(request.query);
    const user = request.user!;
    const result = await this.payslipService.list(user.tenantId, query);
    return reply.send(successResponse(result.items, result.meta));
  };

  getBulletin = async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const user = request.user!;
    const row = await this.payslipService.getById(id, user.tenantId);
    return reply.send(successResponse(row));
  };

  createBulletin = async (request: FastifyRequest, reply: FastifyReply) => {
    const body = PayslipCreateSchema.parse(request.body);
    const user = request.user!;
    const created = await this.payslipService.generate(
      body,
      user.tenantId,
      auditContextFromRequest(request, user),
    );
    return reply.status(201).send(successResponse(created));
  };

  updateBulletin = async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const body = PayslipUpdateSchema.parse(request.body);
    const user = request.user!;
    const updated = await this.payslipService.update(
      id,
      body,
      user.tenantId,
      auditContextFromRequest(request, user),
    );
    return reply.send(successResponse(updated));
  };

  validateBulletin = async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const user = request.user!;
    const row = await this.payslipService.validate(
      id,
      user.tenantId,
      auditContextFromRequest(request, user),
    );
    return reply.send(successResponse(row));
  };

  sendBulletin = async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const user = request.user!;
    const row = await this.payslipService.send(
      id,
      user.tenantId,
      auditContextFromRequest(request, user),
    );
    return reply.send(successResponse(row));
  };

  payBulletin = async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const user = request.user!;
    const row = await this.payslipService.markPaid(
      id,
      user.tenantId,
      auditContextFromRequest(request, user),
    );
    return reply.send(successResponse(row));
  };

  regenerateBulletin = async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const user = request.user!;
    const row = await this.payslipService.regenerate(
      id,
      user.tenantId,
      auditContextFromRequest(request, user),
    );
    return reply.send(successResponse(row));
  };

  simulateBulletin = async (request: FastifyRequest, reply: FastifyReply) => {
    const body = PayslipSimulateSchema.parse(request.body);
    const user = request.user!;
    const result = await this.payslipService.simulate(body, user.tenantId);
    return reply.send(successResponse(result));
  };

  deleteBulletin = async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const user = request.user!;
    await this.payslipService.remove(id, user.tenantId, auditContextFromRequest(request, user));
    return reply.status(204).send();
  };

  listRules = async (request: FastifyRequest, reply: FastifyReply) => {
    const { country } = PayslipRulesQuerySchema.parse(request.query);
    const user = request.user!;
    const rules = await this.payslipService.listRules(country, user.tenantId);
    return reply.send(successResponse(rules));
  };

  replaceRules = async (request: FastifyRequest, reply: FastifyReply) => {
    const { country } = PayslipRulesQuerySchema.parse(request.query);
    const body = PayslipRulesReplaceSchema.parse(request.body);
    const user = request.user!;
    const rules = await this.payslipService.replaceRules(
      country,
      body.rules,
      user.tenantId,
      auditContextFromRequest(request, user),
    );
    return reply.send(successResponse(rules));
  };

  listContributions = async (request: FastifyRequest, reply: FastifyReply) => {
    const query = ContributionRateQuerySchema.parse(request.query);
    const user = request.user!;
    const year = query.year ?? new Date().getFullYear();
    const rows = await this.payslipService.listContributions(query.country, year, user.tenantId);
    return reply.send(successResponse(rows));
  };

  createContribution = async (request: FastifyRequest, reply: FastifyReply) => {
    const body = ContributionRateCreateSchema.parse(request.body);
    const user = request.user!;
    const created = await this.payslipService.addContribution(
      body,
      user.tenantId,
      auditContextFromRequest(request, user),
    );
    return reply.status(201).send(successResponse(created));
  };

  employeeHistory = async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const user = request.user!;
    const history = await this.payslipService.getEmployeeHistory(id, user.tenantId);
    return reply.send(successResponse(history));
  };
}
