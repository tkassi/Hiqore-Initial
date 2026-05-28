-- Payroll module: payslip, rules, contribution rates + PAIE_ADMIN role

ALTER TYPE "user_role" ADD VALUE IF NOT EXISTS 'PAIE_ADMIN';

CREATE TABLE IF NOT EXISTS "payslip" (
  "payslip_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "employee_id" uuid NOT NULL,
  "contract_id" uuid NOT NULL,
  "month" integer NOT NULL,
  "year" integer NOT NULL,
  "period" varchar(7) NOT NULL,
  "status" varchar(20) DEFAULT 'DRAFT' NOT NULL,
  "base_salary" numeric(12, 2) NOT NULL,
  "activity_rate" numeric(5, 2) NOT NULL,
  "gross_salary" numeric(12, 2) NOT NULL,
  "taxable_net" numeric(12, 2),
  "net_pay" numeric(12, 2),
  "total_deductions" numeric(12, 2),
  "total_employer" numeric(12, 2),
  "tax_withheld" numeric(12, 2),
  "lines" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "calculation_log" jsonb,
  "generated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "validated_at" timestamp with time zone,
  "validated_by" varchar(50),
  "sent_at" timestamp with time zone,
  "paid_at" timestamp with time zone,
  "tenant_id" varchar(36) NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "created_by" varchar(36),
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_by" varchar(36)
);

ALTER TABLE "payslip" ADD CONSTRAINT "payslip_employee_id_sal_identity_employee_id_fk"
  FOREIGN KEY ("employee_id") REFERENCES "public"."sal_identity"("employee_id") ON DELETE no action ON UPDATE no action;
ALTER TABLE "payslip" ADD CONSTRAINT "payslip_contract_id_sal_contract_contract_id_fk"
  FOREIGN KEY ("contract_id") REFERENCES "public"."sal_contract"("contract_id") ON DELETE no action ON UPDATE no action;
ALTER TABLE "payslip" ADD CONSTRAINT "payslip_tenant_id_tenants_id_fk"
  FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;

CREATE INDEX IF NOT EXISTS "payslip_employee_period_idx" ON "payslip" ("employee_id", "period");
CREATE INDEX IF NOT EXISTS "payslip_tenant_status_idx" ON "payslip" ("tenant_id", "status");
CREATE INDEX IF NOT EXISTS "payslip_tenant_period_idx" ON "payslip" ("tenant_id", "period");

CREATE TABLE IF NOT EXISTS "payslip_rule" (
  "rule_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "country_code" varchar(10) NOT NULL,
  "name" varchar(100) NOT NULL,
  "name_key" varchar(100) NOT NULL,
  "type" varchar(30) NOT NULL,
  "condition" text,
  "formula" text NOT NULL,
  "base_ref" varchar(50),
  "rate" numeric(7, 4),
  "ceiling" numeric(12, 2),
  "floor" numeric(12, 2),
  "is_employer" boolean DEFAULT false NOT NULL,
  "priority" integer DEFAULT 0 NOT NULL,
  "active" boolean DEFAULT true NOT NULL,
  "tenant_id" varchar(36) NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "created_by" varchar(36),
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_by" varchar(36)
);

ALTER TABLE "payslip_rule" ADD CONSTRAINT "payslip_rule_tenant_id_tenants_id_fk"
  FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;

CREATE INDEX IF NOT EXISTS "payslip_rule_country_active_priority_idx"
  ON "payslip_rule" ("country_code", "active", "priority");
CREATE INDEX IF NOT EXISTS "payslip_rule_tenant_id_idx" ON "payslip_rule" ("tenant_id");

CREATE TABLE IF NOT EXISTS "contribution_rate" (
  "contrib_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "country_code" varchar(10) NOT NULL,
  "year" integer NOT NULL,
  "label" varchar(100) NOT NULL,
  "label_key" varchar(100) NOT NULL,
  "type" varchar(20) NOT NULL,
  "rate" numeric(7, 4) NOT NULL,
  "ceiling" numeric(12, 2),
  "base_ref" varchar(50) NOT NULL,
  "legal_ref" text,
  "effective_date" date NOT NULL,
  "end_date" date,
  "tenant_id" varchar(36) NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "created_by" varchar(36),
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_by" varchar(36)
);

ALTER TABLE "contribution_rate" ADD CONSTRAINT "contribution_rate_tenant_id_tenants_id_fk"
  FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;

CREATE INDEX IF NOT EXISTS "contribution_rate_country_year_idx"
  ON "contribution_rate" ("country_code", "year");
CREATE INDEX IF NOT EXISTS "contribution_rate_tenant_id_idx" ON "contribution_rate" ("tenant_id");

-- Row Level Security
ALTER TABLE payslip ENABLE ROW LEVEL SECURITY;
ALTER TABLE payslip_rule ENABLE ROW LEVEL SECURITY;
ALTER TABLE contribution_rate ENABLE ROW LEVEL SECURITY;

CREATE POLICY payslip_tenant_isolation ON payslip
  FOR ALL
  USING (tenant_id = app.current_tenant_id())
  WITH CHECK (tenant_id = app.current_tenant_id());

CREATE POLICY payslip_rule_tenant_isolation ON payslip_rule
  FOR ALL
  USING (tenant_id = app.current_tenant_id())
  WITH CHECK (tenant_id = app.current_tenant_id());

CREATE POLICY contribution_rate_tenant_isolation ON contribution_rate
  FOR ALL
  USING (tenant_id = app.current_tenant_id())
  WITH CHECK (tenant_id = app.current_tenant_id());
