import type { FastifyReply, FastifyRequest } from "fastify";
import { RefTableParamSchema } from "@hiqore/shared-types";
import type { ReferenceRepository } from "../repositories/reference.repository.js";
import { successResponse } from "../types/api-response.js";

export class ReferenceController {
  constructor(private readonly referenceRepo: ReferenceRepository) {}

  listTables = async (_request: FastifyRequest, reply: FastifyReply) => {
    const tables = await this.referenceRepo.listTables();
    return reply.send(successResponse(tables));
  };

  listValues = async (request: FastifyRequest, reply: FastifyReply) => {
    const { refTableId } = request.params as { refTableId: string };
    const values = await this.referenceRepo.listValues(refTableId);
    return reply.send(successResponse(values));
  };

  listValuesByTableId = async (request: FastifyRequest, reply: FastifyReply) => {
    const { tableId } = RefTableParamSchema.parse(request.params);
    const values = await this.referenceRepo.listActiveValues(tableId);
    return reply.send(successResponse(values));
  };
}
