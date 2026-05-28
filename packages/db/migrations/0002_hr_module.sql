-- Tenant employee number sequence (EMP-YYYY-NNNN)
CREATE TABLE IF NOT EXISTS tenant_employee_sequence (
  tenant_id varchar(36) NOT NULL REFERENCES tenants(id),
  year integer NOT NULL,
  last_value integer NOT NULL DEFAULT 0,
  PRIMARY KEY (tenant_id, year)
);

-- Append-only audit_log (no UPDATE/DELETE)
CREATE OR REPLACE FUNCTION audit_log_deny_mutation()
RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'audit_log is append-only';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS audit_log_no_update ON audit_log;
CREATE TRIGGER audit_log_no_update
  BEFORE UPDATE OR DELETE ON audit_log
  FOR EACH ROW EXECUTE FUNCTION audit_log_deny_mutation();

-- Extended pg_trgm index for HR search
DROP INDEX IF EXISTS sal_identity_name_trgm_idx;
CREATE INDEX sal_identity_search_trgm_idx ON sal_identity USING gin (
  (
    coalesce(birth_last_name, '') || ' ' ||
    coalesce(first_name, '') || ' ' ||
    coalesce(employee_number, '') || ' ' ||
    coalesce(email_work, '')
  ) gin_trgm_ops
);
