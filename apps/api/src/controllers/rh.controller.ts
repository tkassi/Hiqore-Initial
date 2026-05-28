import type { FastifyReply, FastifyRequest } from "fastify";
import {
  ContractCreateSchema,
  ContractUpdateSchema,
  EmployeeCreateSchema,
  EmployeeListQuerySchema,
  EmployeeUpdateSchema,
  SituationCreateSchema,
} from "@hiqore/shared-types";
import { auditContextFromRequest, historyContextFromRequest } from "../lib/request-context.js";
import type { ContractService } from "../services/contract.service.js";
import type { EmployeeService } from "../services/employee.service.js";
import type { SituationService } from "../services/situation.service.js";
import { successResponse } from "../types/api-response.js";

export class RhController {
  constructor(
    private readonly employeeService: EmployeeService,
    private readonly contractService: ContractService,
    private readonly situationService: SituationService,
  ) {}

  listSalaries = async (request: FastifyRequest, reply: FastifyReply) => {
    const query = EmployeeListQuerySchema.parse(request.query);
    const user = request.user!;
    const result = await this.employeeService.findMany(user.tenantId, query);
    return reply.send(successResponse(result.items, result.meta));
  };

  getSalary = async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const user = request.user!;
    const detail = await this.employeeService.getById(id, user.tenantId);
    return reply.send(
      successResponse({
        ...detail.employee,
        contracts: detail.contracts,
        situations: detail.situations,
        currentSituation: detail.currentSituation,
      }),
    );
  };

  createSalary = async (request: FastifyRequest, reply: FastifyReply) => {
    const body = EmployeeCreateSchema.parse(request.body);
    const user = request.user!;
    const created = await this.employeeService.create(
      body,
      user.tenantId,
      auditContextFromRequest(request, user),
    );
    return reply.status(201).send(successResponse(created));
  };

  updateSalary = async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const body = EmployeeUpdateSchema.parse(request.body);
    const user = request.user!;
    const updated = await this.employeeService.update(
      id,
      body,
      user.tenantId,
      auditContextFromRequest(request, user),
    );
    return reply.send(successResponse(updated));
  };

  deleteSalary = async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const user = request.user!;
    const deleted = await this.employeeService.softDelete(
      id,
      user.tenantId,
      auditContextFromRequest(request, user),
    );
    return reply.send(successResponse(deleted));
  };

  listEmployeeContracts = async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const user = request.user!;
    const contracts = await this.contractService.listByEmployee(id, user.tenantId, user.role);
    return reply.send(successResponse(contracts));
  };

  createContract = async (request: FastifyRequest, reply: FastifyReply) => {
    const body = ContractCreateSchema.parse(request.body);
    const user = request.user!;
    const created = await this.contractService.create(
      body,
      user.tenantId,
      auditContextFromRequest(request, user),
    );
    return reply.status(201).send(successResponse(created));
  };

  updateContract = async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const body = ContractUpdateSchema.parse(request.body);
    const user = request.user!;
    const updated = await this.contractService.update(
      id,
      body,
      user.tenantId,
      auditContextFromRequest(request, user),
    );
    return reply.send(successResponse(updated));
  };

  listContractSituations = async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const user = request.user!;
    const situations = await this.situationService.listByContract(id, user.tenantId);
    return reply.send(successResponse(situations));
  };

  createContractSituation = async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const body = SituationCreateSchema.parse(request.body);
    const user = request.user!;
    const created = await this.situationService.create(
      id,
      body,
      user.tenantId,
      auditContextFromRequest(request, user),
      historyContextFromRequest(request, user),
    );
    return reply.status(201).send(successResponse(created));
  };

  getCurrentSituation = async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const user = request.user!;
    const current = await this.situationService.getCurrent(id, user.tenantId);
    return reply.send(successResponse(current));
  };
}
