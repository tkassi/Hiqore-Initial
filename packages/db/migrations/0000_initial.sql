CREATE EXTENSION IF NOT EXISTS "pg_trgm";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TYPE "public"."user_role" AS ENUM('ADMIN', 'RH_GESTIONNAIRE', 'RH_MANAGER', 'DRH', 'MANAGER', 'EMPLOYEE');
CREATE TYPE "public"."employee_status" AS ENUM('ACTIVE', 'SUSPENDED', 'LEFT');
CREATE TYPE "public"."contract_type" AS ENUM('CDI', 'CDD', 'ALTERNANCE', 'STAGE');
CREATE TYPE "public"."work_time_type" AS ENUM('FULL', 'PART');
CREATE TYPE "public"."employee_category" AS ENUM('Cadre', 'Non-cadre', 'TAM');
CREATE TYPE "public"."contract_status" AS ENUM('ACT', 'SUS', 'TERM', 'ARCH');
CREATE TYPE "public"."situation_status" AS ENUM('ACTIVE', 'LEAVE', 'SICK', 'MATERNITY', 'SUSPENDED');
CREATE TYPE "public"."history_operation" AS ENUM('INSERT', 'UPDATE', 'DELETE');
CREATE TYPE "public"."workflow_instance_status" AS ENUM('PENDING', 'COMPLETED', 'REJECTED');
CREATE TYPE "public"."workflow_action" AS ENUM('APPROVE', 'REJECT', 'SUBMIT', 'SIGN', 'ASK_INFO');
CREATE TYPE "public"."tenant_field_entity" AS ENUM('CONTRACT', 'SITUATION');
CREATE TYPE "public"."tenant_field_type" AS ENUM('TEXT', 'NUMBER', 'DATE', 'SELECT', 'BOOLEAN');

CREATE TABLE "tenants" (
  "id" varchar(36) PRIMARY KEY NOT NULL,
  "name" varchar(255) NOT NULL,
  "country_code" varchar(2) NOT NULL,
  "currency_code" varchar(3) NOT NULL,
  "smic_amount" numeric(10, 2) NOT NULL,
  "config_jsonb" jsonb DEFAULT '{}'::jsonb
);

CREATE TABLE "users" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "email" varchar(255) NOT NULL UNIQUE,
  "password_hash" varchar(255) NOT NULL,
  "first_name" varchar(100) NOT NULL,
  "last_name" varchar(100) NOT NULL,
  "role" "user_role" NOT NULL,
  "tenant_id" varchar(36) NOT NULL REFERENCES "tenants"("id"),
  "employee_id" uuid,
  "mfa_secret" varchar(64),
  "refresh_token_hash" varchar(255),
  "last_login" timestamp with time zone,
  "is_active" boolean DEFAULT true NOT NULL
);
CREATE INDEX "users_tenant_id_idx" ON "users" ("tenant_id");

CREATE TABLE "sal_identity" (
  "employee_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "employee_number" varchar(50) NOT NULL UNIQUE,
  "social_security_nr" varchar(20),
  "birth_last_name" varchar(100),
  "usage_last_name" varchar(100) NOT NULL,
  "first_name" varchar(100) NOT NULL,
  "gender" varchar(10),
  "birth_date" date,
  "birth_place" varchar(150),
  "nationality_id" varchar(50),
  "marital_status" varchar(30),
  "nb_children" integer DEFAULT 0,
  "addr_street" varchar(255),
  "addr_zip_code" varchar(20),
  "addr_city" varchar(100),
  "addr_country_id" varchar(50),
  "phone_work" varchar(30),
  "phone_personal" varchar(30),
  "email_work" varchar(255) UNIQUE,
  "email_personal" varchar(255),
  "photo_url" varchar(500),
  "disability_flag" boolean DEFAULT false,
  "disability_date" date,
  "preferred_lang_id" varchar(10) DEFAULT 'fr',
  "status" "employee_status" DEFAULT 'ACTIVE' NOT NULL,
  "tenant_id" varchar(36) NOT NULL REFERENCES "tenants"("id"),
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "created_by" varchar(36),
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_by" varchar(36)
);
CREATE INDEX "sal_identity_tenant_id_idx" ON "sal_identity" ("tenant_id");
CREATE INDEX "sal_identity_employee_number_idx" ON "sal_identity" ("employee_number");
CREATE INDEX "sal_identity_email_work_idx" ON "sal_identity" ("email_work");
CREATE INDEX "sal_identity_name_trgm_idx" ON "sal_identity" USING gin (
  (coalesce("first_name", '') || ' ' || coalesce("usage_last_name", '')) gin_trgm_ops
);

CREATE TABLE "sal_contract" (
  "contract_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "employee_id" uuid NOT NULL REFERENCES "sal_identity"("employee_id"),
  "ctr_number" varchar(50) NOT NULL UNIQUE,
  "company_id" varchar(36),
  "establishment_id" varchar(36),
  "ctr_type_id" "contract_type" NOT NULL,
  "ctr_reason_id" varchar(50),
  "start_date" date NOT NULL,
  "expected_end_date" date,
  "actual_end_date" date,
  "seniority_date" date,
  "trial_period_end" date,
  "work_time_type_id" "work_time_type" DEFAULT 'FULL' NOT NULL,
  "activity_rate" numeric(5, 2) DEFAULT '100.00',
  "weekly_hours" numeric(5, 2) DEFAULT '35.00',
  "category_id" "employee_category",
  "qualification_id" varchar(50),
  "job_position_id" varchar(50),
  "coeff" numeric(8, 2),
  "step_level" varchar(20),
  "grade_level" varchar(20),
  "base_salary" numeric(12, 2),
  "currency_id" varchar(10) DEFAULT 'EUR',
  "payment_method_id" varchar(50),
  "iban" varchar(34),
  "bic" varchar(11),
  "work_location_id" varchar(50),
  "remote_work_flag" boolean DEFAULT false,
  "remote_work_days" integer DEFAULT 0,
  "ctr_status" "contract_status" DEFAULT 'ACT' NOT NULL,
  "wf_status" varchar(30),
  "ctr_json_ext" jsonb DEFAULT '{}'::jsonb,
  "tenant_id" varchar(36) NOT NULL REFERENCES "tenants"("id"),
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "created_by" varchar(36),
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_by" varchar(36)
);
CREATE INDEX "sal_contract_tenant_id_idx" ON "sal_contract" ("tenant_id");
CREATE INDEX "sal_contract_employee_id_idx" ON "sal_contract" ("employee_id");
CREATE INDEX "sal_contract_ctr_number_idx" ON "sal_contract" ("ctr_number");

CREATE TABLE "sal_admin_situation" (
  "sit_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "ctr_id" uuid NOT NULL REFERENCES "sal_contract"("contract_id"),
  "employee_id" uuid NOT NULL REFERENCES "sal_identity"("employee_id"),
  "effective_date" date NOT NULL,
  "end_date" date,
  "version" integer DEFAULT 1 NOT NULL,
  "job_position_id" varchar(50),
  "department_id" varchar(50),
  "service_id" varchar(50),
  "team_id" varchar(50),
  "manager_employee_id" uuid,
  "work_location_id" varchar(50),
  "coeff" numeric(8, 2),
  "step_level" varchar(20),
  "grade_level" varchar(20),
  "base_salary" numeric(12, 2),
  "seniority_bonus" numeric(12, 2),
  "gross_total" numeric(12, 2),
  "work_time_type_id" "work_time_type" DEFAULT 'FULL',
  "activity_rate" numeric(5, 2),
  "weekly_hours" numeric(5, 2),
  "schedule_id" varchar(50),
  "reason_id" varchar(50),
  "status_id" "situation_status" DEFAULT 'ACTIVE' NOT NULL,
  "comments" text,
  "sit_json_ext" jsonb DEFAULT '{}'::jsonb,
  "wf_status" varchar(30),
  "is_current" boolean DEFAULT true NOT NULL,
  "tenant_id" varchar(36) NOT NULL REFERENCES "tenants"("id"),
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "created_by" varchar(36),
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_by" varchar(36),
  "approved_at" timestamp with time zone,
  "approved_by" varchar(36)
);
CREATE INDEX "sal_admin_situation_tenant_id_idx" ON "sal_admin_situation" ("tenant_id");
CREATE INDEX "sal_admin_situation_ctr_id_idx" ON "sal_admin_situation" ("ctr_id");
CREATE INDEX "sal_admin_situation_employee_id_idx" ON "sal_admin_situation" ("employee_id");
CREATE INDEX "sal_admin_situation_is_current_idx" ON "sal_admin_situation" ("is_current");

CREATE TABLE "sal_situation_history" (
  "hist_id" bigserial PRIMARY KEY NOT NULL,
  "sit_id" uuid REFERENCES "sal_admin_situation"("sit_id"),
  "ctr_id" uuid REFERENCES "sal_contract"("contract_id"),
  "employee_id" uuid REFERENCES "sal_identity"("employee_id"),
  "operation" "history_operation" NOT NULL,
  "effective_date" date,
  "before_json" jsonb,
  "after_json" jsonb,
  "diff_json" jsonb,
  "wf_step" varchar(50),
  "user_id" uuid,
  "user_role" varchar(50),
  "ip_address" varchar(45),
  "session_id" varchar(64),
  "comment" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "tenant_id" varchar(36) NOT NULL REFERENCES "tenants"("id")
);
CREATE INDEX "sal_situation_history_tenant_id_idx" ON "sal_situation_history" ("tenant_id");
CREATE INDEX "sal_situation_history_sit_id_idx" ON "sal_situation_history" ("sit_id");
CREATE INDEX "sal_situation_history_created_at_idx" ON "sal_situation_history" ("created_at");

CREATE TABLE "audit_log" (
  "log_id" bigserial PRIMARY KEY NOT NULL,
  "table_name" varchar(100) NOT NULL,
  "record_id" varchar(100) NOT NULL,
  "action" varchar(20) NOT NULL,
  "before_json" jsonb,
  "after_json" jsonb,
  "diff_json" jsonb,
  "user_id" uuid,
  "user_role" varchar(50),
  "ip_address" varchar(45),
  "session_id" varchar(64),
  "tenant_id" varchar(36) NOT NULL REFERENCES "tenants"("id"),
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "hash_chain" varchar(64) NOT NULL
);
CREATE INDEX "audit_log_tenant_id_idx" ON "audit_log" ("tenant_id");
CREATE INDEX "audit_log_created_at_idx" ON "audit_log" ("created_at");
CREATE INDEX "audit_log_table_record_idx" ON "audit_log" ("table_name", "record_id");

CREATE TABLE "workflow_instance" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "wf_code" varchar(50) NOT NULL,
  "entity_type" varchar(50) NOT NULL,
  "entity_id" varchar(100) NOT NULL,
  "current_step" varchar(50),
  "status" "workflow_instance_status" DEFAULT 'PENDING' NOT NULL,
  "config_snapshot" jsonb DEFAULT '{}'::jsonb,
  "tenant_id" varchar(36) NOT NULL REFERENCES "tenants"("id"),
  "created_by" varchar(36),
  "updated_by" varchar(36),
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX "workflow_instance_tenant_id_idx" ON "workflow_instance" ("tenant_id");
CREATE INDEX "workflow_instance_entity_idx" ON "workflow_instance" ("entity_type", "entity_id");

CREATE TABLE "workflow_step" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "instance_id" uuid NOT NULL REFERENCES "workflow_instance"("id"),
  "step_id" varchar(50) NOT NULL,
  "step_label" varchar(255),
  "actor_id" uuid,
  "actor_role" varchar(50),
  "action" "workflow_action",
  "comment" varchar(1000),
  "status" varchar(30) DEFAULT 'PENDING' NOT NULL,
  "due_date" timestamp with time zone,
  "completed_at" timestamp with time zone,
  "tenant_id" varchar(36) NOT NULL REFERENCES "tenants"("id")
);
CREATE INDEX "workflow_step_tenant_id_idx" ON "workflow_step" ("tenant_id");
CREATE INDEX "workflow_step_instance_id_idx" ON "workflow_step" ("instance_id");

CREATE TABLE "ref_table" (
  "ref_table_id" varchar(50) PRIMARY KEY NOT NULL,
  "ref_label_key" varchar(100) NOT NULL,
  "module" varchar(50) NOT NULL,
  "editable" boolean DEFAULT true NOT NULL,
  "versioned" boolean DEFAULT false NOT NULL,
  "hierarchy" boolean DEFAULT false NOT NULL,
  "ref_config" jsonb DEFAULT '{}'::jsonb,
  "ref_permissions" jsonb DEFAULT '{}'::jsonb,
  "ref_active" boolean DEFAULT true NOT NULL
);

CREATE TABLE "ref_value" (
  "ref_id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  "ref_table_id" varchar(50) NOT NULL REFERENCES "ref_table"("ref_table_id"),
  "ref_code" varchar(50) NOT NULL,
  "ref_label_key" varchar(100) NOT NULL,
  "ref_label_skey" varchar(100),
  "ref_parent_id" bigint,
  "ref_order" integer DEFAULT 0,
  "ref_date_debut" date,
  "ref_date_fin" date,
  "ref_metadata" jsonb DEFAULT '{}'::jsonb,
  "ref_active" boolean DEFAULT true NOT NULL
);
CREATE INDEX "ref_value_ref_table_id_idx" ON "ref_value" ("ref_table_id");
CREATE INDEX "ref_value_ref_code_idx" ON "ref_value" ("ref_table_id", "ref_code");

CREATE TABLE "tenant_field_schema" (
  "field_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id" varchar(36) NOT NULL REFERENCES "tenants"("id"),
  "entity" "tenant_field_entity" NOT NULL,
  "field_name" varchar(100) NOT NULL,
  "field_type" "tenant_field_type" NOT NULL,
  "validation_rules" jsonb DEFAULT '{}'::jsonb,
  "ref_table_id" varchar(50) REFERENCES "ref_table"("ref_table_id"),
  "field_order" integer DEFAULT 0,
  "active" boolean DEFAULT true NOT NULL
);
CREATE INDEX "tenant_field_schema_tenant_id_idx" ON "tenant_field_schema" ("tenant_id");
CREATE INDEX "tenant_field_schema_entity_idx" ON "tenant_field_schema" ("tenant_id", "entity");
