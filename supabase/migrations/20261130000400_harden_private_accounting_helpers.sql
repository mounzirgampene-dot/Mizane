-- Trigger-only helper: PostgreSQL invokes it through its trigger binding, not as an RPC.
REVOKE EXECUTE ON FUNCTION private.flag_duplicate_accounting_reference() FROM PUBLIC, anon, authenticated;

-- Private migration snapshots have no direct client grants; enable RLS as defense in depth.
ALTER TABLE private.company_migration_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE private.company_migration_snapshots FORCE ROW LEVEL SECURITY;
