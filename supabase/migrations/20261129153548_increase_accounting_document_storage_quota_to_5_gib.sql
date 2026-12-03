begin;
update private.accounting_company_storage_quotas
set quota_bytes = 5368709120,
    updated_at = now();

create or replace function private.ensure_accounting_company_storage_quota()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  insert into private.accounting_company_storage_quotas(company_id, quota_bytes)
  values (new.id, 5368709120)
  on conflict(company_id) do nothing;
  return new;
end;
$function$;
commit;
