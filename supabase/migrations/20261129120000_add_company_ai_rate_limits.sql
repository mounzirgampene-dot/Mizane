create table if not exists private.company_ai_rate_limit_buckets (
  user_id uuid not null,
  company_id uuid not null,
  window_seconds integer not null check (window_seconds in (60, 3600)),
  window_start timestamptz not null,
  hit_count integer not null default 0 check (hit_count >= 0),
  primary key (user_id, company_id, window_seconds, window_start)
);

create index if not exists company_ai_rate_limit_buckets_expiry_idx
  on private.company_ai_rate_limit_buckets (window_start);

alter table private.company_ai_rate_limit_buckets enable row level security;
revoke all on table private.company_ai_rate_limit_buckets from public, anon, authenticated, service_role;

create or replace function public.consume_company_ai_rate_limit(
  p_user_id uuid,
  p_company_id uuid,
  p_per_minute integer default 12,
  p_per_hour integer default 120
)
returns table(allowed boolean, retry_after_seconds integer, minute_count integer, hour_count integer)
language plpgsql
security definer
set search_path = pg_catalog, public, private
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_min_start timestamptz;
  v_hour_start timestamptz;
  v_min_count integer;
  v_hour_count integer;
  v_min_retry integer;
  v_hour_retry integer;
begin
  if p_user_id is null or p_company_id is null
     or p_per_minute < 1 or p_per_minute > 100
     or p_per_hour < 1 or p_per_hour > 2000 then
    raise exception 'Invalid rate limit parameters' using errcode = '22023';
  end if;

  v_min_start := to_timestamp(floor(extract(epoch from v_now) / 60) * 60);
  v_hour_start := to_timestamp(floor(extract(epoch from v_now) / 3600) * 3600);

  insert into private.company_ai_rate_limit_buckets
    (user_id, company_id, window_seconds, window_start, hit_count)
  values (p_user_id, p_company_id, 60, v_min_start, 1)
  on conflict (user_id, company_id, window_seconds, window_start)
  do update set hit_count = private.company_ai_rate_limit_buckets.hit_count + 1
  returning hit_count into v_min_count;

  insert into private.company_ai_rate_limit_buckets
    (user_id, company_id, window_seconds, window_start, hit_count)
  values (p_user_id, p_company_id, 3600, v_hour_start, 1)
  on conflict (user_id, company_id, window_seconds, window_start)
  do update set hit_count = private.company_ai_rate_limit_buckets.hit_count + 1
  returning hit_count into v_hour_count;

  v_min_retry := greatest(1, ceil(extract(epoch from (v_min_start + interval '60 seconds' - clock_timestamp())))::integer);
  v_hour_retry := greatest(1, ceil(extract(epoch from (v_hour_start + interval '1 hour' - clock_timestamp())))::integer);

  -- Opportunistic cleanup keeps the private counter table bounded.
  delete from private.company_ai_rate_limit_buckets
  where window_start < v_now - interval '2 days';

  return query
  select
    (v_min_count <= p_per_minute and v_hour_count <= p_per_hour),
    case
      when v_min_count > p_per_minute and v_hour_count > p_per_hour then greatest(v_min_retry, v_hour_retry)
      when v_min_count > p_per_minute then v_min_retry
      when v_hour_count > p_per_hour then v_hour_retry
      else 0
    end,
    v_min_count,
    v_hour_count;
end;
$$;

revoke all on function public.consume_company_ai_rate_limit(uuid, uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_company_ai_rate_limit(uuid, uuid, integer, integer) to service_role;
