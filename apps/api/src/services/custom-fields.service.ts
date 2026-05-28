import type { CustomFieldsValidationSchema } from "@hiqore/shared-types";
import type { z } from "zod";
import type { TenantFieldRepository } from "../repositories/tenant-field.repository.js";

type CustomFields = z.infer<typeof CustomFieldsValidationSchema>;

export class CustomFieldsService {
  constructor(private readonly tenantFieldRepo: TenantFieldRepository) {}

  async validateCustomFields(
    tenantId: string,
    entity: "CONTRACT" | "SITUATION",
    fields: CustomFields | undefined,
  ): Promise<CustomFields> {
    if (!fields || Object.keys(fields).length === 0) {
      return {};
    }

    const schema = await this.tenantFieldRepo.listByEntity(tenantId, entity);
    const allowed = new Map(schema.map((f) => [f.fieldName, f.fieldType]));

    for (const key of Object.keys(fields)) {
      if (!allowed.has(key)) {
        throw Object.assign(new Error(`Unknown custom field: ${key}`), {
          statusCode: 400,
          code: "UNKNOWN_CUSTOM_FIELD",
        });
      }
    }

    for (const [fieldName, fieldType] of allowed) {
      const value = fields[fieldName];
      if (value === undefined) continue;
      this.validateType(fieldName, fieldType, value);
    }

    const sanitized: CustomFields = {};
    for (const key of Object.keys(fields)) {
      if (allowed.has(key)) {
        sanitized[key] = fields[key];
      }
    }
    return sanitized;
  }

  private validateType(fieldName: string, fieldType: string, value: unknown): void {
    switch (fieldType) {
      case "TEXT":
        if (typeof value !== "string") {
          throw this.typeError(fieldName, "string");
        }
        break;
      case "NUMBER":
        if (typeof value !== "number" && typeof value !== "string") {
          throw this.typeError(fieldName, "number");
        }
        break;
      case "BOOLEAN":
        if (typeof value !== "boolean") {
          throw this.typeError(fieldName, "boolean");
        }
        break;
      case "DATE":
        if (typeof value !== "string" || Number.isNaN(Date.parse(value))) {
          throw this.typeError(fieldName, "date string");
        }
        break;
      case "SELECT":
        if (typeof value !== "string") {
          throw this.typeError(fieldName, "string");
        }
        break;
    }
  }

  private typeError(fieldName: string, expected: string) {
    return Object.assign(
      new Error(`Invalid type for custom field ${fieldName}, expected ${expected}`),
      { statusCode: 400, code: "INVALID_CUSTOM_FIELD_TYPE" },
    );
  }
}
