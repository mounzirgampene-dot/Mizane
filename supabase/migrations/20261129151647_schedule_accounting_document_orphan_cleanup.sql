create or replace function public.list_orphan_accounting_document_objects(p_limit integer default 200) returns table(object_path text) language plpgsql security definer set search_path='' as $function$
declare v_limit integer:=greatest(1,least(coalesce(p_limit,200),500));begin
if(auth.jwt()->>'role') is distinct from 'service_role' then raise exception 'Service role required.' using errcode='42501';end if;
delete from private.accounting_document_upload_verifications v where v.expires_at<=pg_catalog.clock_timestamp();
delete from private.accounting_company_storage_reservations r where r.expires_at<=pg_catalog.clock_timestamp();
return query select o.name from storage.objects o where o.bucket_id='accounting-evidence' and o.created_at<pg_catalog.clock_timestamp()-interval '24 hours'
and not exists(select 1 from public.accounting_documents d where d.storage_path=o.name)
and not exists(select 1 from private.accounting_document_upload_verifications v where v.bucket_id=o.bucket_id and v.object_path=o.name and v.expires_at>pg_catalog.clock_timestamp())
order by o.created_at asc limit v_limit;end;$function$;
revoke all on function public.list_orphan_accounting_document_objects(integer) from public,anon,authenticated;
grant execute on function public.list_orphan_accounting_document_objects(integer) to service_role;
create or replace function public.verify_mizane_document_cleanup_token(p_token text) returns boolean language plpgsql security definer set search_path='' as $function$
declare v_expected text;begin if(auth.jwt()->>'role') is distinct from 'service_role' then raise exception 'Service role required.' using errcode='42501';end if;
select s.decrypted_secret into v_expected from vault.decrypted_secrets s where s.name='mizane_document_cleanup_token' limit 1;return v_expected is not null and p_token is not null and p_token=v_expected;end;$function$;
revoke all on function public.verify_mizane_document_cleanup_token(text) from public,anon,authenticated;
grant execute on function public.verify_mizane_document_cleanup_token(text) to service_role;
do $block$ begin
if not exists(select 1 from vault.decrypted_secrets where name='mizane_document_cleanup_token') then perform vault.create_secret(encode(extensions.gen_random_bytes(32),'hex'),'mizane_document_cleanup_token','Authentication token for scheduled DEV orphan cleanup');end if;
if not exists(select 1 from vault.decrypted_secrets where name='mizane_cleanup_anon_key') then perform vault.create_secret('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ1ZHNvdmhkdmludnlyd2phbWZvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ1Njc2OTIsImV4cCI6MjExMDE0MzY5Mn0.-tqrkPbjSGrkg4i0kZ7Wq0sO0H1OqFdgie7kSvia1KI','mizane_cleanup_anon_key','Public anon API key for scheduled DEV function invocation');end if;end;$block$;
do $block$ declare v_job_id bigint;begin for v_job_id in select jobid from cron.job where jobname='mizane-cleanup-accounting-document-orphans' loop perform cron.unschedule(v_job_id);end loop;
perform cron.schedule('mizane-cleanup-accounting-document-orphans','17 3 * * *',$command$select net.http_post(url:='https://rudsovhdvinvyrwjamfo.supabase.co/functions/v1/cleanup-accounting-document-orphans',headers:=jsonb_build_object('Content-Type','application/json','apikey',(select decrypted_secret from vault.decrypted_secrets where name='mizane_cleanup_anon_key'),'x-mizane-cleanup-token',(select decrypted_secret from vault.decrypted_secrets where name='mizane_document_cleanup_token')),body:='{"source":"pg_cron"}'::jsonb) as request_id;$command$);end;$block$;