alter table public.accounting_document_cleanup_candidates
  drop constraint if exists accounting_document_cleanup_candidates_status_check;
alter table public.accounting_document_cleanup_candidates
  add constraint accounting_document_cleanup_candidates_status_check
  check (status = any (array['pending'::text, 'deleting'::text, 'retained'::text, 'deleted'::text, 'protected'::text]));
alter table public.accounting_document_cleanup_candidates
  add column if not exists deletion_claimed_at timestamptz;

create or replace function private.prevent_accounting_document_cleanup_race()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if exists (
    select 1
    from public.accounting_document_cleanup_candidates c
    where c.company_id = new.company_id
      and c.storage_path = new.storage_path
      and c.status = 'deleting'
      and c.deletion_claimed_at > pg_catalog.now() - interval '15 minutes'
  ) then
    raise exception 'Ce fichier est en cours de nettoyage et ne peut pas être rattaché pendant cette opération.'
      using errcode = '55000';
  end if;
  return new;
end;
$function$;

revoke all on function private.prevent_accounting_document_cleanup_race() from public, anon, authenticated;

drop trigger if exists prevent_accounting_document_cleanup_race on public.accounting_documents;
create trigger prevent_accounting_document_cleanup_race
before insert on public.accounting_documents
for each row execute function private.prevent_accounting_document_cleanup_race();

create or replace function public.list_orphan_accounting_document_objects(p_limit integer default 200)
returns table(object_path text, company_id uuid, file_size bigint, object_created_at timestamptz)
language plpgsql security definer set search_path = ''
as $function$
declare v_limit integer := greatest(1, least(coalesce(p_limit, 200), 500));
begin
  if (auth.jwt() ->> 'role') is distinct from 'service_role' then
    raise exception 'Service role required.' using errcode = '42501';
  end if;
  update public.accounting_document_cleanup_candidates
  set status = 'pending', deletion_claimed_at = null
  where status = 'deleting' and deletion_claimed_at < pg_catalog.now() - interval '15 minutes';
  delete from private.accounting_document_upload_verifications v where v.expires_at <= pg_catalog.clock_timestamp();
  delete from private.accounting_company_storage_reservations r where r.expires_at <= pg_catalog.clock_timestamp();
  return query
  select o.name, c.id, greatest(0, coalesce(nullif(o.metadata ->> 'size', '')::bigint, 0)), o.created_at
  from storage.objects o
  join public.companies c on c.id = case
    when split_part(o.name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then split_part(o.name, '/', 1)::uuid else null end
  where o.bucket_id = 'accounting-evidence'
    and o.created_at < pg_catalog.clock_timestamp() - interval '24 hours'
    and o.name ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[^/]+$'
    and not exists (select 1 from public.accounting_documents d where d.storage_path = o.name)
    and not exists (select 1 from private.accounting_document_upload_verifications v
      where v.bucket_id = o.bucket_id and v.object_path = o.name and v.expires_at > pg_catalog.clock_timestamp())
  order by o.created_at asc limit v_limit;
end;
$function$;
