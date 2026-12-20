-- Remplacer les changements Postgres bruts par un Broadcast privé minimal.
-- Les messages ne contiennent ni lignes comptables, ni factures, ni paie.
do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'accounting_entries',
    'company_billing',
    'company_payroll_data'
  ] loop
    if exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = table_name
    ) then
      execute format('alter publication supabase_realtime drop table public.%I', table_name);
    end if;
  end loop;
end;
$$;

create or replace function private.broadcast_company_sync_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_table_name not in (
    'accounting_entries',
    'company_billing',
    'company_payroll_data'
  ) then
    return new;
  end if;

  perform realtime.send(
    jsonb_build_object('table', tg_table_name),
    'company_changed',
    'mizane-company-sync:' || new.company_id::text,
    true
  );
  return new;
end;
$$;

revoke all on function private.broadcast_company_sync_change() from public, anon, authenticated;

drop trigger if exists accounting_entries_realtime_sync on public.accounting_entries;
create trigger accounting_entries_realtime_sync
after insert or update on public.accounting_entries
for each row execute function private.broadcast_company_sync_change();

drop trigger if exists company_billing_realtime_sync on public.company_billing;
create trigger company_billing_realtime_sync
after insert or update on public.company_billing
for each row execute function private.broadcast_company_sync_change();

drop trigger if exists company_payroll_data_realtime_sync on public.company_payroll_data;
create trigger company_payroll_data_realtime_sync
after insert or update on public.company_payroll_data
for each row execute function private.broadcast_company_sync_change();

drop policy if exists mizane_company_sync_receive on realtime.messages;
create policy mizane_company_sync_receive
on realtime.messages
for select
to authenticated
using (
  extension = 'broadcast'
  and exists (
    select 1
    from public.company_memberships membership
    where membership.user_id = (select auth.uid())
      and membership.status::text = 'active'
      and realtime.topic() = 'mizane-company-sync:' || membership.company_id::text
  )
);
