import type { FastifyReply, FastifyRequest } from "fastify";
import { TenantFieldEntityQuerySchema } from "@hiqore/shared-types";
import type { TenantFieldRepository } from "../repositories/tenant-field.repository.js";
import { successResponse } from "../types/api-response.js";

export class MetaController {
  constructor(private readonly tenantFieldRepo: TenantFieldRepository) {}

  listTenantFields = async (request: FastifyRequest, reply: FastifyReply) => {
    const query = TenantFieldEntityQuerySchema.parse(request.query);
    const tenantId = request.user!.tenantId;
    const fields = await this.tenantFieldRepo.listByEntity(tenantId, query.entity);
    return reply.send(successResponse(fields));
  };
}
