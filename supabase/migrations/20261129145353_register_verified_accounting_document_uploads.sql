create or replace function public.register_accounting_document_upload_verification(
  p_bucket_id text, p_object_path text, p_company_id uuid, p_document_id uuid,
  p_actor_id uuid, p_file_size bigint, p_mime_type text
) returns void language plpgsql security definer set search_path = '' as $function$
begin
  if (auth.jwt() ->> 'role') is distinct from 'service_role' then raise exception 'Service role required.' using errcode = '42501'; end if;
  if p_bucket_id <> 'accounting-evidence' or p_file_size <= 0
     or p_mime_type not in ('application/pdf','image/jpeg','image/png','image/webp')
     or p_object_path <> p_company_id::text || '/' || p_document_id::text || '/' || pg_catalog.split_part(p_object_path, '/', 3)
     or pg_catalog.length(p_object_path) - pg_catalog.length(pg_catalog.replace(p_object_path, '/', '')) <> 2 then
    raise exception 'Invalid document upload verification.' using errcode = '22023';
  end if;
  insert into private.accounting_document_upload_verifications(bucket_id,object_path,company_id,document_id,actor_id,file_size,mime_type)
  values(p_bucket_id,p_object_path,p_company_id,p_document_id,p_actor_id,p_file_size,p_mime_type)
  on conflict(bucket_id,object_path) do update set company_id=excluded.company_id,document_id=excluded.document_id,
    actor_id=excluded.actor_id,file_size=excluded.file_size,mime_type=excluded.mime_type,
    created_at=pg_catalog.now(),expires_at=pg_catalog.now()+interval '10 minutes';
end;
$function$;
revoke all on function public.register_accounting_document_upload_verification(text,text,uuid,uuid,uuid,bigint,text) from public, anon, authenticated;
grant execute on function public.register_accounting_document_upload_verification(text,text,uuid,uuid,uuid,bigint,text) to service_role;