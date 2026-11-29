create table if not exists private.mizane_rate_limit_buckets (
  user_id uuid not null,
  action text not null check (action in ('create_company', 'create_invitation')),
  window_seconds integer not null check (window_seconds in (3600, 86400)),
  window_start timestamptz not null,
  hit_count integer not null default 0 check (hit_count >= 0),
  primary key (user_id, action, window_seconds, window_start)
);

create index if not exists mizane_rate_limit_buckets_expiry_idx
  on private.mizane_rate_limit_buckets (window_start);

alter table private.mizane_rate_limit_buckets enable row level security;
revoke all on table private.mizane_rate_limit_buckets from public, anon, authenticated, service_role;

create or replace function public.consume_mizane_rate_limit(
  p_user_id uuid,
  p_action text
)
returns table(allowed boolean, retry_after_seconds integer, hour_count integer, day_count integer)
language plpgsql
security definer
set search_path = pg_catalog, public, private
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_hour_start timestamptz;
  v_day_start timestamptz;
  v_hour_limit integer;
  v_day_limit integer;
  v_hour_count integer;
  v_day_count integer;
  v_hour_retry integer;
  v_day_retry integer;
begin
  if p_user_id is null or p_action not in ('create_company', 'create_invitation') then
    raise exception 'Invalid rate limit request' using errcode = '22023';
  end if;

  if p_action = 'create_company' then
    v_hour_limit := 3;
    v_day_limit := 5;
  else
    v_hour_limit := 10;
    v_day_limit := 30;
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_user_id::text || ':' || p_action, 0)
  );

  v_hour_start := pg_catalog.to_timestamp(floor(extract(epoch from v_now) / 3600) * 3600);
  v_day_start := pg_catalog.to_timestamp(floor(extract(epoch from v_now) / 86400) * 86400);

  insert into private.mizane_rate_limit_buckets
    (user_id, action, window_seconds, window_start, hit_count)
  values (p_user_id, p_action, 3600, v_hour_start, 1)
  on conflict (user_id, action, window_seconds, window_start)
  do update set hit_count = private.mizane_rate_limit_buckets.hit_count + 1
  returning hit_count into v_hour_count;

  insert into private.mizane_rate_limit_buckets
    (user_id, action, window_seconds, window_start, hit_count)
  values (p_user_id, p_action, 86400, v_day_start, 1)
  on conflict (user_id, action, window_seconds, window_start)
  do update set hit_count = private.mizane_rate_limit_buckets.hit_count + 1
  returning hit_count into v_day_count;

  v_hour_retry := greatest(1, ceil(extract(epoch from (v_hour_start + interval '1 hour' - pg_catalog.clock_timestamp())))::integer);
  v_day_retry := greatest(1, ceil(extract(epoch from (v_day_start + interval '1 day' - pg_catalog.clock_timestamp())))::integer);

  delete from private.mizane_rate_limit_buckets
  where window_start < v_now - interval '8 days';

  return query
  select
    (v_hour_count <= v_hour_limit and v_day_count <= v_day_limit),
    case
      when v_hour_count > v_hour_limit and v_day_count > v_day_limit then greatest(v_hour_retry, v_day_retry)
      when v_hour_count > v_hour_limit then v_hour_retry
      when v_day_count > v_day_limit then v_day_retry
      else 0
    end,
    v_hour_count,
    v_day_count;
end;
$$;

revoke all on function public.consume_mizane_rate_limit(uuid, text) from public, anon, authenticated;
grant execute on function public.consume_mizane_rate_limit(uuid, text) to service_role;

create or replace function public.create_company(
  p_legal_name text,
  p_country_code text,
  p_base_currency text,
  p_accounting_standard text,
  p_timezone text default 'Africa/Casablanca'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_company_id uuid;
  v_limit record;
begin
  if v_user_id is null then
    raise exception 'Authentification requise.' using errcode = '28000';
  end if;

  if p_legal_name is null or length(trim(p_legal_name)) not between 2 and 180 then
    raise exception 'Raison sociale invalide.' using errcode = '22023';
  end if;
  if p_country_code is null or upper(p_country_code) !~ '^[A-Z]{2}$' then
    raise exception 'Code pays invalide.' using errcode = '22023';
  end if;
  if p_base_currency is null or upper(p_base_currency) !~ '^[A-Z]{3}$' then
    raise exception 'Code devise invalide.' using errcode = '22023';
  end if;
  if p_accounting_standard is null or length(trim(p_accounting_standard)) not between 2 and 40 then
    raise exception 'Référentiel comptable invalide.' using errcode = '22023';
  end if;

  select * into v_limit
  from public.consume_mizane_rate_limit(v_user_id, 'create_company');
  if not coalesce(v_limit.allowed, false) then
    raise exception 'Limite de création atteinte. Réessayez après le délai indiqué.'
      using errcode = 'P0001',
      detail = coalesce(v_limit.retry_after_seconds, 3600)::text;
  end if;

  insert into public.companies (
    legal_name, country_code, base_currency, accounting_standard, timezone, created_by
  ) values (
    trim(p_legal_name), upper(p_country_code), upper(p_base_currency),
    trim(p_accounting_standard), coalesce(nullif(trim(p_timezone), ''), 'Africa/Casablanca'),
    v_user_id
  ) returning id into v_company_id;

  insert into public.company_memberships (company_id, user_id, role, status)
  values (v_company_id, v_user_id, 'admin', 'active');

  insert into public.company_settings (company_id)
  values (v_company_id);

  insert into public.audit_logs (company_id, actor_user_id, action, entity_type, entity_id)
  values (v_company_id, v_user_id, 'company.created', 'company', v_company_id::text);

  return v_company_id;
end;
$function$;
