create or replace function public.consume_mizane_rate_limit(p_user_id uuid, p_action text)
returns table(allowed boolean, retry_after_seconds integer, hour_count integer, day_count integer)
language plpgsql security definer set search_path = 'pg_catalog', 'public', 'private'
as $function$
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
  if p_user_id is null or p_action not in ('create_company', 'create_invitation', 'upload_accounting_document') then
    raise exception 'Invalid rate limit request' using errcode = '22023';
  end if;
  if p_action = 'create_company' then
    v_hour_limit := 3; v_day_limit := 5;
  elsif p_action = 'create_invitation' then
    v_hour_limit := 10; v_day_limit := 30;
  else
    v_hour_limit := 20; v_day_limit := 100;
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_user_id::text || ':' || p_action, 0));
  v_hour_start := pg_catalog.to_timestamp(floor(extract(epoch from v_now) / 3600) * 3600);
  v_day_start := pg_catalog.to_timestamp(floor(extract(epoch from v_now) / 86400) * 86400);
  insert into private.mizane_rate_limit_buckets(user_id, action, window_seconds, window_start, hit_count)
  values (p_user_id, p_action, 3600, v_hour_start, 1)
  on conflict (user_id, action, window_seconds, window_start)
  do update set hit_count = private.mizane_rate_limit_buckets.hit_count + 1
  returning hit_count into v_hour_count;
  insert into private.mizane_rate_limit_buckets(user_id, action, window_seconds, window_start, hit_count)
  values (p_user_id, p_action, 86400, v_day_start, 1)
  on conflict (user_id, action, window_seconds, window_start)
  do update set hit_count = private.mizane_rate_limit_buckets.hit_count + 1
  returning hit_count into v_day_count;
  v_hour_retry := greatest(1, ceil(extract(epoch from (v_hour_start + interval '1 hour' - pg_catalog.clock_timestamp())))::integer);
  v_day_retry := greatest(1, ceil(extract(epoch from (v_day_start + interval '1 day' - pg_catalog.clock_timestamp())))::integer);
  delete from private.mizane_rate_limit_buckets where window_start < v_now - interval '8 days';
  return query select
    (v_hour_count <= v_hour_limit and v_day_count <= v_day_limit),
    case
      when v_hour_count > v_hour_limit and v_day_count > v_day_limit then greatest(v_hour_retry, v_day_retry)
      when v_hour_count > v_hour_limit then v_hour_retry
      when v_day_count > v_day_limit then v_day_retry
      else 0
    end,
    v_hour_count, v_day_count;
end;
$function$;