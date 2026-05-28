-- Row Level Security for multi-tenant isolation
-- When app.tenant_id is unset (auth bootstrap), SELECT is allowed for login lookup on users only.

ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE sal_identity ENABLE ROW LEVEL SECURITY;
ALTER TABLE sal_contract ENABLE ROW LEVEL SECURITY;
ALTER TABLE sal_admin_situation ENABLE ROW LEVEL SECURITY;
ALTER TABLE sal_situation_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow_instance ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow_step ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_field_schema ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION app.current_tenant_id() RETURNS text AS $$
  SELECT nullif(current_setting('app.tenant_id', true), '');
$$ LANGUAGE sql STABLE;

CREATE POLICY tenants_tenant_isolation ON tenants
  FOR ALL
  USING (id = app.current_tenant_id() OR app.current_tenant_id() IS NULL)
  WITH CHECK (id = app.current_tenant_id() OR app.current_tenant_id() IS NULL);

CREATE POLICY users_tenant_isolation ON users
  FOR ALL
  USING (tenant_id = app.current_tenant_id() OR app.current_tenant_id() IS NULL)
  WITH CHECK (tenant_id = app.current_tenant_id());

CREATE POLICY sal_identity_tenant_isolation ON sal_identity
  FOR ALL
  USING (tenant_id = app.current_tenant_id())
  WITH CHECK (tenant_id = app.current_tenant_id());

CREATE POLICY sal_contract_tenant_isolation ON sal_contract
  FOR ALL
  USING (tenant_id = app.current_tenant_id())
  WITH CHECK (tenant_id = app.current_tenant_id());

CREATE POLICY sal_admin_situation_tenant_isolation ON sal_admin_situation
  FOR ALL
  USING (tenant_id = app.current_tenant_id())
  WITH CHECK (tenant_id = app.current_tenant_id());

CREATE POLICY sal_situation_history_tenant_isolation ON sal_situation_history
  FOR ALL
  USING (tenant_id = app.current_tenant_id())
  WITH CHECK (tenant_id = app.current_tenant_id());

CREATE POLICY audit_log_tenant_isolation ON audit_log
  FOR ALL
  USING (tenant_id = app.current_tenant_id())
  WITH CHECK (tenant_id = app.current_tenant_id());

CREATE POLICY workflow_instance_tenant_isolation ON workflow_instance
  FOR ALL
  USING (tenant_id = app.current_tenant_id())
  WITH CHECK (tenant_id = app.current_tenant_id());

CREATE POLICY workflow_step_tenant_isolation ON workflow_step
  FOR ALL
  USING (tenant_id = app.current_tenant_id())
  WITH CHECK (tenant_id = app.current_tenant_id());

CREATE POLICY tenant_field_schema_tenant_isolation ON tenant_field_schema
  FOR ALL
  USING (tenant_id = app.current_tenant_id())
  WITH CHECK (tenant_id = app.current_tenant_id());
