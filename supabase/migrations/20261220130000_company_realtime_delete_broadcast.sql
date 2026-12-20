-- Les suppressions physiques doivent également invalider les autres appareils.
create or replace function private.broadcast_company_sync_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_company_id uuid;
begin
  if tg_table_name not in (
    'accounting_entries',
    'company_billing',
    'company_payroll_data'
  ) then
    if tg_op = 'DELETE' then return old; end if;
    return new;
  end if;

  if tg_op = 'DELETE' then
    target_company_id := old.company_id;
  else
    target_company_id := new.company_id;
  end if;

  perform realtime.send(
    jsonb_build_object('table', tg_table_name),
    'company_changed',
    'mizane-company-sync:' || target_company_id::text,
    true
  );

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

drop trigger if exists accounting_entries_realtime_sync on public.accounting_entries;
create trigger accounting_entries_realtime_sync
after insert or update or delete on public.accounting_entries
for each row execute function private.broadcast_company_sync_change();

drop trigger if exists company_billing_realtime_sync on public.company_billing;
create trigger company_billing_realtime_sync
after insert or update or delete on public.company_billing
for each row execute function private.broadcast_company_sync_change();

drop trigger if exists company_payroll_data_realtime_sync on public.company_payroll_data;
create trigger company_payroll_data_realtime_sync
after insert or update or delete on public.company_payroll_data
for each row execute function private.broadcast_company_sync_change();
