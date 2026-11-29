alter table public.accounting_notifications
  drop constraint if exists accounting_notifications_category_check;
alter table public.accounting_notifications
  add constraint accounting_notifications_category_check
  check (category = any (array['error'::text, 'suspicious'::text, 'storage_cleanup'::text]));

create table if not exists public.accounting_document_cleanup_candidates (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  storage_path text not null,
  file_name text not null,
  file_size bigint not null default 0 check (file_size >= 0),
  object_created_at timestamptz not null,
  detected_at timestamptz not null default now(),
  status text not null default 'pending'
    check (status = any (array['pending'::text, 'retained'::text, 'deleted'::text, 'protected'::text])),
  action_by uuid references auth.users(id) on delete set null,
  action_at timestamptz,
  unique (company_id, storage_path)
);

create index if not exists accounting_document_cleanup_candidates_company_status_idx
  on public.accounting_document_cleanup_candidates(company_id, status, detected_at desc);

alter table public.accounting_document_cleanup_candidates enable row level security;
revoke all on public.accounting_document_cleanup_candidates from public, anon, authenticated;
grant select, insert, update on public.accounting_document_cleanup_candidates to service_role;

drop function if exists public.list_orphan_accounting_document_objects(integer);
create function public.list_orphan_accounting_document_objects(p_limit integer default 200)
returns table(object_path text, company_id uuid, file_size bigint, object_created_at timestamptz)
language plpgsql security definer set search_path = ''
as $function$
declare v_limit integer := greatest(1, least(coalesce(p_limit, 200), 500));
begin
  if (auth.jwt() ->> 'role') is distinct from 'service_role' then
    raise exception 'Service role required.' using errcode = '42501';
  end if;
  delete from private.accounting_document_upload_verifications v where v.expires_at <= pg_catalog.clock_timestamp();
  delete from private.accounting_company_storage_reservations r where r.expires_at <= pg_catalog.clock_timestamp();
  return query
  select o.name, c.id,
    greatest(0, coalesce(nullif(o.metadata ->> 'size', '')::bigint, 0)),
    o.created_at
  from storage.objects o
  join public.companies c on c.id = case
    when split_part(o.name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then split_part(o.name, '/', 1)::uuid else null end
  where o.bucket_id = 'accounting-evidence'
    and o.created_at < pg_catalog.clock_timestamp() - interval '24 hours'
    and o.name ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[^/]+$'
    and not exists (select 1 from public.accounting_documents d where d.storage_path = o.name)
    and not exists (select 1 from private.accounting_document_upload_verifications v
      where v.bucket_id = o.bucket_id and v.object_path = o.name
        and v.expires_at > pg_catalog.clock_timestamp())
  order by o.created_at asc limit v_limit;
end;
$function$;
revoke all on function public.list_orphan_accounting_document_objects(integer) from public, anon, authenticated;
grant execute on function public.list_orphan_accounting_document_objects(integer) to service_role;

create or replace function public.create_accounting_document_cleanup_notice(p_company_id uuid)
returns integer language plpgsql security definer set search_path = ''
as $function$
declare v_actor uuid; v_event_uid uuid; v_count integer; v_bytes bigint; v_inserted integer;
begin
  if (auth.jwt() ->> 'role') is distinct from 'service_role' then
    raise exception 'Service role required.' using errcode = '42501';
  end if;
  select m.user_id into v_actor from public.company_memberships m
  where m.company_id = p_company_id and m.status = 'active' and m.role = 'admin'
  order by m.created_at asc limit 1;
  if v_actor is null then return 0; end if;
  select count(*)::integer, coalesce(sum(c.file_size), 0)::bigint into v_count, v_bytes
  from public.accounting_document_cleanup_candidates c
  where c.company_id = p_company_id and c.status = 'pending';
  if v_count = 0 then return 0; end if;
  v_event_uid := md5(p_company_id::text || ':' || (pg_catalog.timezone('UTC', pg_catalog.now()))::date::text)::uuid;
  with inserted as (
    insert into public.accounting_notifications(
      event_uid, company_id, recipient_user_id, actor_user_id, category, severity,
      title, message, entity_type, entity_id, details
    )
    select v_event_uid, p_company_id, m.user_id, v_actor, 'storage_cleanup', 'info',
      'Nettoyage du stockage à examiner',
      'MIZANE a repéré ' || v_count::text || ' fichier(s) potentiellement inutilisés représentant environ '
        || pg_catalog.round(v_bytes::numeric / 1048576, 1)::text
        || ' Mio. Aucun fichier n’a été supprimé. Vérifiez la liste avant toute décision.',
      'accounting_document_cleanup', p_company_id::text,
      pg_catalog.jsonb_build_object('candidate_count', v_count, 'bytes', v_bytes)
    from public.company_memberships m
    where m.company_id = p_company_id and m.status = 'active' and m.role = 'admin'
    on conflict (event_uid, recipient_user_id) do nothing
    returning 1
  ) select count(*)::integer into v_inserted from inserted;
  return v_inserted;
end;
$function$;
revoke all on function public.create_accounting_document_cleanup_notice(uuid) from public, anon, authenticated;
grant execute on function public.create_accounting_document_cleanup_notice(uuid) to service_role;
