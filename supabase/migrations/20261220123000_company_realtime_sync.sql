-- Notifications Realtime : seuls les changements des tables synchronisées
-- sont publiés. Les payloads servent de signaux ; les clients relisent via
-- les API existantes, qui conservent RLS et contrôles de version.
do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'accounting_entries',
    'company_billing',
    'company_payroll_data'
  ] loop
    if to_regclass('public.' || table_name) is not null
      and not exists (
        select 1
        from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = table_name
      ) then
      execute format('alter publication supabase_realtime add table public.%I', table_name);
    end if;
  end loop;
end;
$$;
