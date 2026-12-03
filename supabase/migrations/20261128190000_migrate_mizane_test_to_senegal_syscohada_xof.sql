begin;

create schema if not exists private;

create table if not exists private.company_migration_snapshots (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  migration_key text not null,
  snapshot jsonb not null,
  created_at timestamptz not null default now(),
  unique(company_id, migration_key)
);

revoke all on private.company_migration_snapshots from public, anon, authenticated;

do $mig$
declare
  v_company_id uuid := '8867da86-27cc-4160-8b55-949e29418cdc';
  v_entries integer;
  v_lines integer;
  v_unbalanced integer;
begin
  if not exists (select 1 from public.companies where id = v_company_id) then
    raise notice 'DEV fixture company is absent; skipping the DEV-only accounting conversion.';
  else
  select count(*) into v_entries
  from public.accounting_entries where company_id = v_company_id;

  select count(*) into v_lines
  from public.accounting_entry_lines where company_id = v_company_id;

  select count(*) into v_unbalanced
  from (
    select e.id
    from public.accounting_entries e
    join public.accounting_entry_lines l on l.entry_id = e.id
    where e.company_id = v_company_id
    group by e.id
    having abs(sum(l.debit) - sum(l.credit)) > 0.01
  ) q;

  if v_entries <> 16 or v_unbalanced <> 0 then
    raise exception 'Migration stopped: expected 16 balanced entries; found %, unbalanced %', v_entries, v_unbalanced;
  end if;

  if exists (
    select 1 from public.companies
    where id = v_company_id
      and (legal_name <> 'MIZANE TEST' or country_code <> 'MA' or base_currency <> 'MAD' or accounting_standard <> 'IFRS')
  ) then
    raise exception 'Migration stopped: company source configuration changed since audit';
  end if;

  if not exists (
    select 1 from public.accounting_settings
    where company_id = v_company_id
      and settings->>'country' = 'GN'
      and settings->>'currency' = 'GNF'
      and settings->>'plan' = 'cgnc'
  ) then
    raise exception 'Migration stopped: accounting settings source configuration changed since audit';
  end if;

  insert into private.company_migration_snapshots(company_id, migration_key, snapshot)
  select
    c.id,
    '20261128_senegal_syscohada_xof_v1',
    jsonb_build_object(
      'company', to_jsonb(c),
      'settings', to_jsonb(s),
      'entries', coalesce((select jsonb_agg(to_jsonb(e) order by e.entry_date, e.created_at, e.id) from public.accounting_entries e where e.company_id = c.id), '[]'::jsonb),
      'entry_lines', coalesce((select jsonb_agg(to_jsonb(l) order by l.entry_id, l.line_number) from public.accounting_entry_lines l where l.company_id = c.id), '[]'::jsonb),
      'thirds', coalesce((select jsonb_agg(to_jsonb(t) order by t.name, t.id) from public.accounting_thirds t where t.company_id = c.id), '[]'::jsonb),
      'assets', coalesce((select jsonb_agg(to_jsonb(a) order by a.name, a.id) from public.accounting_assets a where a.company_id = c.id), '[]'::jsonb),
      'custom_accounts', coalesce((select jsonb_agg(to_jsonb(ca) order by ca.code, ca.id) from public.accounting_custom_accounts ca where ca.company_id = c.id), '[]'::jsonb)
    )
  from public.companies c
  join public.accounting_settings s on s.company_id = c.id
  where c.id = v_company_id
  on conflict (company_id, migration_key) do nothing;

  if not exists (
    select 1 from private.company_migration_snapshots
    where company_id = v_company_id
      and migration_key = '20261128_senegal_syscohada_xof_v1'
  ) then
    raise exception 'Migration stopped: pre-migration snapshot was not created';
  end if;

  update public.accounting_entry_lines
  set account_code = case account_code
    when '314' then '311'
    when '112' then '4453'
    when '135' then '401'
    when '212' then '211'
    when '222' then '218'
    when '4421' then '411'
    when '4455' then '4431'
    when '514' then '521'
    when '5141' then '5211'
    when '516' then '571'
    when '5161' then '571'
    when '711' then '701'
    else account_code
  end
  where company_id = v_company_id
    and account_code in ('314','112','135','212','222','4421','4455','514','5141','516','5161','711');

  update public.accounting_entries
  set sync_version = sync_version + 1,
      updated_at = now()
  where company_id = v_company_id;

  update public.companies
  set country_code = 'SN',
      base_currency = 'XOF',
      accounting_standard = 'SYSCOHADA',
      timezone = 'Africa/Dakar',
      updated_at = now()
  where id = v_company_id;

  update public.accounting_settings
  set settings = settings || jsonb_build_object(
        'country', 'SN',
        'currency', 'XOF',
        'plan', 'syscohada',
        'locale', 'fr-SN',
        'language', 'fr'
      ),
      sync_version = sync_version + 1,
      updated_at = now()
  where company_id = v_company_id;

  select count(*) into v_unbalanced
  from (
    select e.id
    from public.accounting_entries e
    join public.accounting_entry_lines l on l.entry_id = e.id
    where e.company_id = v_company_id
    group by e.id
    having abs(sum(l.debit) - sum(l.credit)) > 0.01
  ) q;

  if v_unbalanced <> 0 then
    raise exception 'Migration stopped: % entries became unbalanced', v_unbalanced;
  end if;
  end if;
end $mig$;

commit;