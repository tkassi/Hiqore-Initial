import { payslip } from "@hiqore/db";
import { and, count, desc, eq, sql } from "drizzle-orm";
import type { PayslipLine, PayslipListQuery, PayslipUpdateInput } from "@hiqore/shared-types";
import { BaseRepository } from "./base.repository.js";

export type PayslipRow = typeof payslip.$inferSelect;

export interface PayslipInsertData {
  employeeId: string;
  contractId: string;
  month: number;
  year: number;
  period: string;
  baseSalary: string;
  activityRate: string;
  grossSalary: string;
  taxableNet: string;
  netPay: string;
  totalDeductions: string;
  totalEmployer: string;
  taxWithheld: string;
  lines: PayslipLine[];
  calculationLog: Record<string, unknown>;
}

export class PayslipRepository extends BaseRepository {
  async findMany(tenantId: string, query: PayslipListQuery) {
    return this.withTenant(tenantId, async () => {
      const conditions = [eq(payslip.tenantId, tenantId)];
      if (query.month) conditions.push(eq(payslip.month, query.month));
      if (query.year) conditions.push(eq(payslip.year, query.year));
      if (query.employeeId) conditions.push(eq(payslip.employeeId, query.employeeId));
      if (query.status) conditions.push(eq(payslip.status, query.status));

      const where = and(...conditions);
      const offset = (query.page - 1) * query.pageSize;

      const [items, [totalRow]] = await Promise.all([
        this.db
          .select()
          .from(payslip)
          .where(where)
          .orderBy(desc(payslip.period), desc(payslip.generatedAt))
          .limit(query.pageSize)
          .offset(offset),
        this.db.select({ total: count() }).from(payslip).where(where),
      ]);

      return { items, total: Number(totalRow?.total ?? 0) };
    });
  }

  async findById(payslipId: string, tenantId: string) {
    return this.withTenant(tenantId, async () => {
      const [row] = await this.db
        .select()
        .from(payslip)
        .where(and(eq(payslip.tenantId, tenantId), eq(payslip.payslipId, payslipId)))
        .limit(1);
      return row;
    });
  }

  async findByEmployeePeriod(
    employeeId: string,
    period: string,
    tenantId: string,
  ) {
    return this.withTenant(tenantId, async () => {
      const [row] = await this.db
        .select()
        .from(payslip)
        .where(
          and(
            eq(payslip.tenantId, tenantId),
            eq(payslip.employeeId, employeeId),
            eq(payslip.period, period),
          ),
        )
        .limit(1);
      return row;
    });
  }

  async findHistoryByEmployee(employeeId: string, tenantId: string, limit = 12) {
    return this.withTenant(tenantId, async () =>
      this.db
        .select()
        .from(payslip)
        .where(and(eq(payslip.tenantId, tenantId), eq(payslip.employeeId, employeeId)))
        .orderBy(desc(payslip.period))
        .limit(limit),
    );
  }

  async create(data: PayslipInsertData, tenantId: string, createdBy: string) {
    return this.withTenant(tenantId, async () => {
      const [row] = await this.db
        .insert(payslip)
        .values({
          ...data,
          status: "DRAFT",
          tenantId,
          createdBy,
          updatedBy: createdBy,
        })
        .returning();
      return row;
    });
  }

  async update(
    payslipId: string,
    data: Partial<PayslipInsertData> & PayslipUpdateInput & { status?: string },
    tenantId: string,
    updatedBy: string,
  ) {
    return this.withTenant(tenantId, async () => {
      const [row] = await this.db
        .update(payslip)
        .set({ ...data, updatedBy, updatedAt: new Date() })
        .where(and(eq(payslip.tenantId, tenantId), eq(payslip.payslipId, payslipId)))
        .returning();
      return row;
    });
  }

  async updateStatus(
    payslipId: string,
    status: string,
    tenantId: string,
    updatedBy: string,
    extra: Partial<typeof payslip.$inferInsert> = {},
  ) {
    return this.withTenant(tenantId, async () => {
      const [row] = await this.db
        .update(payslip)
        .set({ status, updatedBy, updatedAt: new Date(), ...extra })
        .where(and(eq(payslip.tenantId, tenantId), eq(payslip.payslipId, payslipId)))
        .returning();
      return row;
    });
  }

  async delete(payslipId: string, tenantId: string) {
    return this.withTenant(tenantId, async () => {
      const [row] = await this.db
        .delete(payslip)
        .where(
          and(
            eq(payslip.tenantId, tenantId),
            eq(payslip.payslipId, payslipId),
            eq(payslip.status, "DRAFT"),
          ),
        )
        .returning();
      return row;
    });
  }

  async replaceCalculation(
    payslipId: string,
    calc: PayslipInsertData,
    tenantId: string,
    updatedBy: string,
  ) {
    return this.withTenant(tenantId, async () => {
      const [row] = await this.db
        .update(payslip)
        .set({
          baseSalary: calc.baseSalary,
          activityRate: calc.activityRate,
          grossSalary: calc.grossSalary,
          taxableNet: calc.taxableNet,
          netPay: calc.netPay,
          totalDeductions: calc.totalDeductions,
          totalEmployer: calc.totalEmployer,
          taxWithheld: calc.taxWithheld,
          lines: calc.lines,
          calculationLog: calc.calculationLog,
          generatedAt: sql`now()`,
          updatedBy,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(payslip.tenantId, tenantId),
            eq(payslip.payslipId, payslipId),
            eq(payslip.status, "DRAFT"),
          ),
        )
        .returning();
      return row;
    });
  }
}
