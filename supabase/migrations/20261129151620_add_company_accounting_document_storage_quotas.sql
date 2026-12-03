create table if not exists private.accounting_company_storage_quotas(company_id uuid primary key references public.companies(id) on delete cascade,quota_bytes bigint not null default 2147483648 check(quota_bytes>=0),updated_at timestamptz not null default now());
create table if not exists private.accounting_company_storage_reservations(reservation_id uuid primary key,company_id uuid not null references public.companies(id) on delete cascade,actor_id uuid not null,reserved_bytes bigint not null check(reserved_bytes>0),created_at timestamptz not null default now(),expires_at timestamptz not null default(now()+interval '30 minutes'));
alter table private.accounting_company_storage_quotas enable row level security;
alter table private.accounting_company_storage_reservations enable row level security;
revoke all on table private.accounting_company_storage_quotas,private.accounting_company_storage_reservations from public,anon,authenticated;
grant usage on schema private to service_role;
grant select,insert,update,delete on private.accounting_company_storage_quotas to service_role;
grant select,insert,update,delete on private.accounting_company_storage_reservations to service_role;
insert into private.accounting_company_storage_quotas(company_id,quota_bytes) select id,2147483648 from public.companies on conflict(company_id) do nothing;
create or replace function private.ensure_accounting_company_storage_quota() returns trigger language plpgsql security definer set search_path='' as $function$
begin insert into private.accounting_company_storage_quotas(company_id,quota_bytes) values(new.id,2147483648) on conflict(company_id) do nothing; return new; end;$function$;
revoke all on function private.ensure_accounting_company_storage_quota() from public,anon,authenticated;
drop trigger if exists ensure_accounting_company_storage_quota on public.companies;
create trigger ensure_accounting_company_storage_quota after insert on public.companies for each row execute function private.ensure_accounting_company_storage_quota();
create or replace function public.reserve_accounting_document_storage(p_company_id uuid,p_actor_id uuid,p_reservation_id uuid,p_bytes bigint)
returns table(allowed boolean,used_bytes bigint,reserved_bytes bigint,quota_bytes bigint) language plpgsql security definer set search_path='' as $function$
declare v_quota bigint;v_used bigint;v_reserved bigint;v_existing private.accounting_company_storage_reservations%rowtype;
begin
if(auth.jwt()->>'role') is distinct from 'service_role' then raise exception 'Service role required.' using errcode='42501';end if;
if p_company_id is null or p_actor_id is null or p_reservation_id is null or p_bytes<=0 then raise exception 'Invalid storage reservation.' using errcode='22023';end if;
if not exists(select 1 from public.company_memberships m where m.company_id=p_company_id and m.user_id=p_actor_id and m.status='active' and m.role=any(array['admin','accountant']::public.company_role[])) then raise exception 'Active finance membership required.' using errcode='42501';end if;
perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_company_id::text||':accounting_storage_quota',0));
delete from private.accounting_company_storage_reservations r where r.company_id=p_company_id and r.expires_at<=pg_catalog.clock_timestamp();
select r.* into v_existing from private.accounting_company_storage_reservations r where r.reservation_id=p_reservation_id and r.company_id=p_company_id and r.actor_id=p_actor_id and r.expires_at>pg_catalog.clock_timestamp();
if found then
select q.quota_bytes into v_quota from private.accounting_company_storage_quotas q where q.company_id=p_company_id;
select coalesce(sum(case when o.metadata->>'size'~'^[0-9]+$' then(o.metadata->>'size')::bigint else 0 end),0) into v_used from storage.objects o where o.bucket_id='accounting-evidence' and pg_catalog.left(o.name,37)=p_company_id::text||'/';
select coalesce(sum(r.reserved_bytes),0) into v_reserved from private.accounting_company_storage_reservations r where r.company_id=p_company_id and r.expires_at>pg_catalog.clock_timestamp() and r.reservation_id<>p_reservation_id;
return query select(v_used+v_reserved+v_existing.reserved_bytes<=v_quota),v_used,v_reserved+v_existing.reserved_bytes,v_quota;return;end if;
select q.quota_bytes into v_quota from private.accounting_company_storage_quotas q where q.company_id=p_company_id;
if v_quota is null then raise exception 'Company storage quota is not configured.' using errcode='55000';end if;
select coalesce(sum(case when o.metadata->>'size'~'^[0-9]+$' then(o.metadata->>'size')::bigint else 0 end),0) into v_used from storage.objects o where o.bucket_id='accounting-evidence' and pg_catalog.left(o.name,37)=p_company_id::text||'/';
select coalesce(sum(r.reserved_bytes),0) into v_reserved from private.accounting_company_storage_reservations r where r.company_id=p_company_id and r.expires_at>pg_catalog.clock_timestamp();
if v_used+v_reserved+p_bytes>v_quota then return query select false,v_used,v_reserved,v_quota;return;end if;
insert into private.accounting_company_storage_reservations(reservation_id,company_id,actor_id,reserved_bytes,expires_at) values(p_reservation_id,p_company_id,p_actor_id,p_bytes,pg_catalog.clock_timestamp()+interval '30 minutes');
return query select true,v_used,v_reserved+p_bytes,v_quota;end;$function$;
revoke all on function public.reserve_accounting_document_storage(uuid,uuid,uuid,bigint) from public,anon,authenticated;
grant execute on function public.reserve_accounting_document_storage(uuid,uuid,uuid,bigint) to service_role;
create or replace function public.release_accounting_document_storage_reservation(p_reservation_id uuid) returns boolean language plpgsql security definer set search_path='' as $function$
declare v_deleted boolean:=false;begin if(auth.jwt()->>'role') is distinct from 'service_role' then raise exception 'Service role required.' using errcode='42501';end if;delete from private.accounting_company_storage_reservations r where r.reservation_id=p_reservation_id returning true into v_deleted;return coalesce(v_deleted,false);end;$function$;
revoke all on function public.release_accounting_document_storage_reservation(uuid) from public,anon,authenticated;
grant execute on function public.release_accounting_document_storage_reservation(uuid) to service_role;