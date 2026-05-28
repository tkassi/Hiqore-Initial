import { salAdminSituation, salContract, salIdentity } from "@hiqore/db";
import { and, asc, count, desc, eq, ne, sql, type AnyColumn } from "drizzle-orm";
import type { EmployeeCreateInput, EmployeeListQuery } from "@hiqore/shared-types";
import { setTenantContext } from "../lib/tenant-context.js";
import { BaseRepository } from "./base.repository.js";

export interface EmployeeFindManyParams {
  tenantId: string;
  page: number;
  pageSize: number;
  sort: string;
  search?: string;
  status?: EmployeeListQuery["status"];
  departmentId?: string;
  ctrTypeId?: EmployeeListQuery["ctrTypeId"];
}

const SORT_COLUMNS: Record<string, AnyColumn> = {
  createdAt: salIdentity.createdAt,
  firstName: salIdentity.firstName,
  usageLastName: salIdentity.usageLastName,
  employeeNumber: salIdentity.employeeNumber,
  status: salIdentity.status,
};

function parseSort(sort: string): { column: AnyColumn; direction: "asc" | "desc" } {
  const [field = "createdAt", dir = "desc"] = sort.split(":");
  const column = SORT_COLUMNS[field ?? "createdAt"] ?? salIdentity.createdAt;
  return { column, direction: dir === "asc" ? "asc" : "desc" };
}

export class EmployeeRepository extends BaseRepository {
  async findMany(params: EmployeeFindManyParams) {
    const { tenantId, page, pageSize, sort, search, status, departmentId, ctrTypeId } = params;
    return this.withTenant(tenantId, async () => {
      const offset = (page - 1) * pageSize;
      const conditions = [eq(salIdentity.tenantId, tenantId)];

      if (status) {
        conditions.push(eq(salIdentity.status, status));
      }

      if (search) {
        conditions.push(
          sql`(
            coalesce(${salIdentity.birthLastName}, '') || ' ' ||
            coalesce(${salIdentity.firstName}, '') || ' ' ||
            coalesce(${salIdentity.employeeNumber}, '') || ' ' ||
            coalesce(${salIdentity.emailWork}, '')
          ) %> ${search}`,
        );
      }

      if (departmentId) {
        conditions.push(
          sql`exists (
            select 1 from ${salAdminSituation} sas
            where sas.employee_id = ${salIdentity.employeeId}
              and sas.tenant_id = ${tenantId}
              and sas.is_current = true
              and sas.department_id = ${departmentId}
          )`,
        );
      }

      if (ctrTypeId) {
        conditions.push(
          sql`exists (
            select 1 from ${salContract} sc
            where sc.employee_id = ${salIdentity.employeeId}
              and sc.tenant_id = ${tenantId}
              and sc.ctr_status = 'ACT'
              and sc.ctr_type_id = ${ctrTypeId}
          )`,
        );
      }

      const where = and(...conditions);
      const { column, direction } = parseSort(sort);
      const orderBy = direction === "asc" ? asc(column) : desc(column);

      const [items, totalResult] = await Promise.all([
        this.db.select().from(salIdentity).where(where).orderBy(orderBy).limit(pageSize).offset(offset),
        this.db.select({ total: count() }).from(salIdentity).where(where),
      ]);

      return { items, total: totalResult[0]?.total ?? 0 };
    });
  }

  async findById(employeeId: string, tenantId: string) {
    return this.withTenant(tenantId, async () => {
      const [employee] = await this.db
        .select()
        .from(salIdentity)
        .where(and(eq(salIdentity.tenantId, tenantId), eq(salIdentity.employeeId, employeeId)))
        .limit(1);

      if (!employee) return null;

      const contracts = await this.db
        .select()
        .from(salContract)
        .where(and(eq(salContract.tenantId, tenantId), eq(salContract.employeeId, employeeId)))
        .orderBy(desc(salContract.startDate));

      const situations = await this.db
        .select()
        .from(salAdminSituation)
        .where(and(eq(salAdminSituation.tenantId, tenantId), eq(salAdminSituation.employeeId, employeeId)))
        .orderBy(desc(salAdminSituation.effectiveDate));

      const [currentSituation] = await this.db
        .select()
        .from(salAdminSituation)
        .where(
          and(
            eq(salAdminSituation.tenantId, tenantId),
            eq(salAdminSituation.employeeId, employeeId),
            eq(salAdminSituation.isCurrent, true),
          ),
        )
        .limit(1);

      return { employee, contracts, situations, currentSituation: currentSituation ?? null };
    });
  }

  async nextEmployeeNumber(tenantId: string): Promise<string> {
    const year = new Date().getFullYear();
    await setTenantContext(this.pgClient, tenantId);

    try {
      const [row] = await this.pgClient<{ last_value: number }[]>`
        INSERT INTO tenant_employee_sequence (tenant_id, year, last_value)
        VALUES (${tenantId}, ${year}, 1)
        ON CONFLICT (tenant_id, year)
        DO UPDATE SET last_value = tenant_employee_sequence.last_value + 1
        RETURNING last_value
      `;

      // Validate that row was returned (ON CONFLICT...RETURNING should always return a row)
      if (!row || typeof row.last_value !== "number") {
        throw new Error(`Failed to generate employee sequence for tenant ${tenantId}, year ${year}`);
      }

      return `EMP-${year}-${String(row.last_value).padStart(4, "0")}`;
    } catch (error) {
      // Log and re-throw with context
      const message = error instanceof Error ? error.message : "Unknown error";
      throw new Error(`Employee sequence generation failed for tenant ${tenantId}, year ${year}: ${message}`);
    }
  }

  async create(data: EmployeeCreateInput, tenantId: string, createdBy: string, employeeNumber: string) {
    return this.withTenant(tenantId, async () =>
      this.db
        .insert(salIdentity)
        .values({
          employeeNumber,
          socialSecurityNr: data.socialSecurityNr,
          birthLastName: data.birthLastName,
          usageLastName: data.usageLastName,
          firstName: data.firstName,
          gender: data.gender,
          birthDate: data.birthDate,
          birthPlace: data.birthPlace,
          nationalityId: data.nationalityId,
          maritalStatus: data.maritalStatus,
          nbChildren: data.nbChildren,
          addrStreet: data.addrStreet,
          addrZipCode: data.addrZipCode,
          addrCity: data.addrCity,
          addrCountryId: data.addrCountryId,
          phoneWork: data.phoneWork,
          phonePersonal: data.phonePersonal,
          emailWork: data.emailWork,
          emailPersonal: data.emailPersonal,
          photoUrl: data.photoUrl,
          disabilityFlag: data.disabilityFlag,
          disabilityDate: data.disabilityDate,
          preferredLangId: data.preferredLangId ?? "fr",
          status: data.status ?? "ACTIVE",
          tenantId,
          createdBy,
          updatedBy: createdBy,
        })
        .returning(),
    );
  }

  async update(
    employeeId: string,
    data: Partial<EmployeeCreateInput>,
    tenantId: string,
    updatedBy: string,
  ) {
    return this.withTenant(tenantId, async () =>
      this.db
        .update(salIdentity)
        .set({ ...data, updatedBy, updatedAt: new Date() })
        .where(and(eq(salIdentity.tenantId, tenantId), eq(salIdentity.employeeId, employeeId)))
        .returning(),
    );
  }

  async softDelete(employeeId: string, tenantId: string, updatedBy: string) {
    return this.withTransaction(tenantId, async () => {
      const today = new Date().toISOString().slice(0, 10);
      const [employee] = await this.db
        .update(salIdentity)
        .set({ status: "LEFT", updatedBy, updatedAt: new Date() })
        .where(and(eq(salIdentity.tenantId, tenantId), eq(salIdentity.employeeId, employeeId)))
        .returning();

      if (employee) {
        await this.db
          .update(salContract)
          .set({ actualEndDate: today, ctrStatus: "TERM", updatedBy, updatedAt: new Date() })
          .where(
            and(
              eq(salContract.tenantId, tenantId),
              eq(salContract.employeeId, employeeId),
              eq(salContract.ctrStatus, "ACT"),
            ),
          );
      }

      return employee;
    });
  }

  async exists(employeeNumber: string, tenantId: string): Promise<boolean> {
    return this.withTenant(tenantId, async () => {
      const [row] = await this.db
        .select({ employeeId: salIdentity.employeeId })
        .from(salIdentity)
        .where(and(eq(salIdentity.tenantId, tenantId), eq(salIdentity.employeeNumber, employeeNumber)))
        .limit(1);
      return Boolean(row);
    });
  }

  async emailExistsInTenant(
    emailWork: string,
    tenantId: string,
    excludeEmployeeId?: string,
  ): Promise<boolean> {
    return this.withTenant(tenantId, async () => {
      const conditions = [eq(salIdentity.tenantId, tenantId), eq(salIdentity.emailWork, emailWork)];
      if (excludeEmployeeId) {
        conditions.push(ne(salIdentity.employeeId, excludeEmployeeId));
      }
      const [row] = await this.db
        .select({ employeeId: salIdentity.employeeId })
        .from(salIdentity)
        .where(and(...conditions))
        .limit(1);
      return Boolean(row);
    });
  }
}
