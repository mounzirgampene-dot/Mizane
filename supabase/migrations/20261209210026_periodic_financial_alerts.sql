-- MIZANE — Alertes financières périodiques côté serveur.
-- Les contrôles sont exécutés par pg_cron, sur les écritures cloud de chaque société.
-- L'activation reste opt-in depuis Analyses financières.

alter table public.accounting_notifications
  drop constraint if exists accounting_notifications_category_check;
alter table public.accounting_notifications
  add constraint accounting_notifications_category_check
  check (category in ('error','suspicious','financial'));

create table if not exists private.company_financial_alert_runs (
  company_id uuid not null references public.companies(id) on delete cascade,
  frequency text not null check (frequency in ('daily','weekly','monthly')),
  period_start date not null,
  period_end date not null,
  checked_at timestamptz not null default now(),
  primary key (company_id, frequency, period_start, period_end)
);

revoke all on private.company_financial_alert_runs from public, anon, authenticated;

create or replace function private.run_financial_alert_checks()
returns integer
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_company record;
  v_frequency text;
  v_timezone text;
  v_local_today date;
  v_period_start date;
  v_period_end date;
  v_previous_start date;
  v_previous_end date;
  v_settings jsonb;
  v_min_margin numeric;
  v_max_expense_growth numeric;
  v_alert_deficit boolean;
  v_alert_anomalies boolean;
  v_income numeric;
  v_expenses numeric;
  v_previous_income numeric;
  v_previous_expenses numeric;
  v_margin numeric;
  v_expense_growth numeric;
  v_unbalanced integer;
  v_currency text;
  v_alert_count integer := 0;
  v_alert_code text;
  v_alert_title text;
  v_alert_message text;
  v_severity text;
  v_event_uid uuid;
begin
  for v_company in
    select c.id, c.timezone, c.base_currency, s.settings
    from public.companies c
    join public.accounting_settings s on s.company_id = c.id
    where c.archived_at is null
      and coalesce(s.settings->'financialAlertSettings'->>'periodicEnabled','false') = 'true'
  loop
    v_settings := coalesce(v_company.settings->'financialAlertSettings','{}'::jsonb);
    v_frequency := case when v_settings->>'frequency' in ('daily','weekly','monthly')
      then v_settings->>'frequency' else 'daily' end;
    select coalesce(nullif(v_company.timezone,''),'UTC') into v_timezone;
    if not exists (select 1 from pg_catalog.pg_timezone_names z where z.name = v_timezone) then
      v_timezone := 'UTC';
    end if;
    v_local_today := (now() at time zone v_timezone)::date;

    if v_frequency = 'weekly' then
      v_period_end := date_trunc('week', v_local_today::timestamp)::date - 1;
      v_period_start := v_period_end - 6;
    elsif v_frequency = 'monthly' then
      v_period_end := date_trunc('month', v_local_today::timestamp)::date - 1;
      v_period_start := date_trunc('month', v_period_end::timestamp)::date;
    else
      v_period_end := v_local_today - 1;
      v_period_start := v_period_end;
    end if;
    v_previous_end := v_period_start - 1;
    if v_frequency = 'weekly' then
      v_previous_start := v_previous_end - 6;
    elsif v_frequency = 'monthly' then
      v_previous_start := (v_period_start - interval '1 month')::date;
    else
      v_previous_start := v_previous_end;
    end if;

    insert into private.company_financial_alert_runs(company_id,frequency,period_start,period_end)
    values (v_company.id,v_frequency,v_period_start,v_period_end)
    on conflict do nothing;
    if not found then
      continue;
    end if;

    v_min_margin := case
      when (v_settings->>'minimumMarginPercent') ~ '^-?[0-9]+(\\.[0-9]+)?$'
        then (v_settings->>'minimumMarginPercent')::numeric else 10 end;
    v_max_expense_growth := case
      when (v_settings->>'maximumExpenseGrowthPercent') ~ '^[0-9]+(\\.[0-9]+)?$'
        then (v_settings->>'maximumExpenseGrowthPercent')::numeric else 15 end;
    v_alert_deficit := coalesce((v_settings->>'alertOnDeficit')::boolean,true);
    v_alert_anomalies := coalesce((v_settings->>'alertOnAnomalies')::boolean,true);
    v_currency := coalesce(nullif(v_company.base_currency,''),'devise de la société');

    with account_types as (
      select a.code, a.account_type
      from private.accounting_plan_accounts a
      where a.plan_id = coalesce(v_company.settings->>'plan','')
      union all
      select a.code, a.account_type
      from public.accounting_custom_accounts a
      where a.company_id = v_company.id
    ),
    totals as (
      select
        coalesce(sum(case when t.account_type='income' then l.credit-l.debit else 0 end),0) as income,
        coalesce(sum(case when t.account_type='expense' then l.debit-l.credit else 0 end),0) as expenses
      from public.accounting_entries e
      join public.accounting_entry_lines l on l.entry_id=e.id and l.company_id=e.company_id
      join account_types t on t.code=l.account_code
      where e.company_id=v_company.id and coalesce(e.is_reversed,false)=false
        and e.entry_date between v_period_start and v_period_end
    )
    select income,expenses into v_income,v_expenses from totals;

    with account_types as (
      select a.code, a.account_type from private.accounting_plan_accounts a
      where a.plan_id = coalesce(v_company.settings->>'plan','')
      union all
      select a.code, a.account_type from public.accounting_custom_accounts a where a.company_id=v_company.id
    )
    select
      coalesce(sum(case when t.account_type='income' then l.credit-l.debit else 0 end),0),
      coalesce(sum(case when t.account_type='expense' then l.debit-l.credit else 0 end),0)
    into v_previous_income,v_previous_expenses
    from public.accounting_entries e
    join public.accounting_entry_lines l on l.entry_id=e.id and l.company_id=e.company_id
    join account_types t on t.code=l.account_code
    where e.company_id=v_company.id and coalesce(e.is_reversed,false)=false
      and e.entry_date between v_previous_start and v_previous_end;

    v_margin := case when v_income > 0 then ((v_income-v_expenses)/v_income)*100 else null end;
    v_expense_growth := case when v_previous_expenses > 0
      then ((v_expenses-v_previous_expenses)/v_previous_expenses)*100 else null end;

    select count(*)::integer into v_unbalanced
    from (
      select e.id
      from public.accounting_entries e
      join public.accounting_entry_lines l on l.entry_id=e.id and l.company_id=e.company_id
      where e.company_id=v_company.id and coalesce(e.is_reversed,false)=false
        and e.entry_date between v_period_start and v_period_end
      group by e.id
      having abs(coalesce(sum(l.debit),0)-coalesce(sum(l.credit),0)) > 0.01
    ) q;

    if v_alert_deficit and v_income > 0 and v_income-v_expenses < 0 then
      v_alert_code := 'deficit';
      v_alert_title := 'Résultat déficitaire';
      v_alert_message := 'La période du '||v_period_start||' au '||v_period_end||
        ' présente un résultat négatif de '||round(v_income-v_expenses,2)||' '||v_currency||'.';
      v_severity := 'error';
      perform private.insert_periodic_financial_alert(v_company.id,v_period_start,v_period_end,v_alert_code,v_alert_title,v_alert_message,v_severity);
      v_alert_count := v_alert_count + 1;
    end if;

    if v_margin is not null and v_margin < v_min_margin then
      v_alert_code := 'low_margin';
      v_alert_title := 'Marge sous le seuil configuré';
      v_alert_message := 'La marge calculée est de '||round(v_margin,2)||' %, sous le seuil de '||v_min_margin||
        ' % pour la période du '||v_period_start||' au '||v_period_end||'.';
      v_severity := 'warning';
      perform private.insert_periodic_financial_alert(v_company.id,v_period_start,v_period_end,v_alert_code,v_alert_title,v_alert_message,v_severity);
      v_alert_count := v_alert_count + 1;
    end if;

    if v_expense_growth is not null and v_expense_growth > v_max_expense_growth then
      v_alert_code := 'expense_growth';
      v_alert_title := 'Progression des charges élevée';
      v_alert_message := 'Les charges ont progressé de '||round(v_expense_growth,2)||' % par rapport à la période précédente, au-delà du seuil de '||
        v_max_expense_growth||' %.';
      v_severity := 'warning';
      perform private.insert_periodic_financial_alert(v_company.id,v_period_start,v_period_end,v_alert_code,v_alert_title,v_alert_message,v_severity);
      v_alert_count := v_alert_count + 1;
    end if;

    if v_alert_anomalies and v_unbalanced > 0 then
      v_alert_code := 'unbalanced_entries';
      v_alert_title := 'Écritures déséquilibrées détectées';
      v_alert_message := v_unbalanced||' écriture(s) présentent un écart débit/crédit supérieur à 0,01 pour la période du '||
        v_period_start||' au '||v_period_end||'. Vérification requise.';
      v_severity := 'warning';
      perform private.insert_periodic_financial_alert(v_company.id,v_period_start,v_period_end,v_alert_code,v_alert_title,v_alert_message,v_severity);
      v_alert_count := v_alert_count + 1;
    end if;
  end loop;
  return v_alert_count;
end;
$function$;

create or replace function private.insert_periodic_financial_alert(
  p_company_id uuid,
  p_period_start date,
  p_period_end date,
  p_alert_code text,
  p_title text,
  p_message text,
  p_severity text
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_event_uid uuid;
begin
  v_event_uid := (substr(md5(p_company_id::text||':'||p_period_start::text||':'||p_period_end::text||':'||p_alert_code),1,8)||'-'||
    substr(md5(p_company_id::text||':'||p_period_start::text||':'||p_period_end::text||':'||p_alert_code),9,4)||'-4'||
    substr(md5(p_company_id::text||':'||p_period_start::text||':'||p_period_end::text||':'||p_alert_code),14,3)||'-8'||
    substr(md5(p_company_id::text||':'||p_period_start::text||':'||p_period_end::text||':'||p_alert_code),18,3)||'-'||
    substr(md5(p_company_id::text||':'||p_period_start::text||':'||p_period_end::text||':'||p_alert_code),21,12))::uuid;

  insert into public.accounting_notifications(
    event_uid,company_id,recipient_user_id,actor_user_id,category,severity,title,message,entity_type,entity_id,details
  )
  select v_event_uid,m.company_id,m.user_id,null,'financial',p_severity,left(p_title,180),left(p_message,2000),
    'financial_period',p_period_end::text,
    jsonb_build_object('period_start',p_period_start,'period_end',p_period_end,'alert_code',p_alert_code,'source','server_periodic_check')
  from public.company_memberships m
  where m.company_id=p_company_id and m.status::text='active' and m.role::text in ('admin','accountant')
  on conflict(event_uid,recipient_user_id) do nothing;
end;
$function$;

revoke all on function private.run_financial_alert_checks() from public,anon,authenticated;
revoke all on function private.insert_periodic_financial_alert(uuid,date,date,text,text,text,text) from public,anon,authenticated;
grant execute on function private.run_financial_alert_checks() to postgres;

do $schedule$
declare
  v_job_id bigint;
begin
  select jobid into v_job_id from cron.job where jobname='mizane-financial-alerts-hourly' limit 1;
  if v_job_id is not null then
    perform cron.unschedule(v_job_id);
  end if;
  perform cron.schedule('mizane-financial-alerts-hourly','15 * * * *',
    'select private.run_financial_alert_checks();');
end;
$schedule$;

comment on function private.run_financial_alert_checks() is
  'Contrôle périodique des indicateurs financiers des sociétés ayant explicitement activé les alertes.';
