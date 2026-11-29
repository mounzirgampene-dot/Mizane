create or replace function public.list_orphan_accounting_document_objects(p_limit integer default 200)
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

do $block$
begin
  if exists (select 1 from cron.job where jobname = 'mizane-cleanup-accounting-document-orphans') then
    perform cron.unschedule('mizane-cleanup-accounting-document-orphans');
  end if;
  if not exists (select 1 from cron.job where jobname = 'mizane-scan-accounting-document-orphans') then
    perform cron.schedule(
      'mizane-scan-accounting-document-orphans',
      '17 3 * * *',
      $command$
        select net.http_post(
          url := 'https://rudsovhdvinvyrwjamfo.supabase.co/functions/v1/cleanup-accounting-document-orphans',
          headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'mizane_cleanup_anon_key'),
            'x-mizane-cleanup-token', (select decrypted_secret from vault.decrypted_secrets where name = 'mizane_document_cleanup_token')
          ),
          body := '{"action":"scan","source":"pg_cron"}'::jsonb
        ) as request_id;
      $command$
    );
  end if;
end;
$block$;
