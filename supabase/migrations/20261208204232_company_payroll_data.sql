-- MIZANE — Coffre privé des données de paie par entreprise.
-- À appliquer d'abord en DEV après revue et sauvegarde. Ne pas appliquer en production automatiquement.

begin;

create table if not exists public.company_payroll_data (
  company_id uuid primary key references public.companies(id) on delete cascade,
  payload jsonb not null default '{}'::jsonb check (jsonb_typeof(payload) = 'object'),
  version integer not null default 1 check (version > 0),
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint company_payroll_payload_size check (octet_length(payload::text) <= 2097152)
);

create index if not exists company_payroll_data_updated_idx
  on public.company_payroll_data (updated_at desc);

alter table public.company_payroll_data enable row level security;
alter table public.company_payroll_data force row level security;

grant select, insert, update on public.company_payroll_data to authenticated;
revoke all on public.company_payroll_data from anon;

create policy company_payroll_select_authorized on public.company_payroll_data
  for select to authenticated
  using (private.has_company_role(company_id, array['admin','accountant']::public.company_role[]));

create policy company_payroll_insert_authorized on public.company_payroll_data
  for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and updated_by = (select auth.uid())
    and private.has_company_role(company_id, array['admin','accountant']::public.company_role[])
  );

create policy company_payroll_update_authorized on public.company_payroll_data
  for update to authenticated
  using (private.has_company_role(company_id, array['admin','accountant']::public.company_role[]))
  with check (
    updated_by = (select auth.uid())
    and private.has_company_role(company_id, array['admin','accountant']::public.company_role[])
  );

create or replace function public.save_company_payroll_data(
  p_company_id uuid,
  p_expected_version integer,
  p_payload jsonb
)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_version integer;
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Authentification requise.' using errcode = '28000';
  end if;
  if not private.has_company_role(p_company_id, array['admin','accountant']::public.company_role[]) then
    raise exception 'Accès au coffre de paie refusé.' using errcode = '42501';
  end if;
  if p_expected_version is null or p_expected_version < 0 then
    raise exception 'Version de paie invalide.' using errcode = '22023';
  end if;
  if p_expected_version > 0 and not exists (
    select 1 from public.company_payroll_data d where d.company_id = p_company_id
  ) then
    raise exception 'Conflit de version : rechargez les données de paie.' using errcode = '40001';
  end if;
  if p_payload is null or jsonb_typeof(p_payload) <> 'object'
     or octet_length(p_payload::text) > 2097152 then
    raise exception 'Contenu de paie invalide ou trop volumineux.' using errcode = '22023';
  end if;

  insert into public.company_payroll_data (
    company_id, payload, version, created_by, updated_by
  ) values (
    p_company_id, p_payload, 1, v_user_id, v_user_id
  )
  on conflict (company_id) do update
    set payload = excluded.payload,
        version = public.company_payroll_data.version + 1,
        updated_by = v_user_id,
        updated_at = now()
    where public.company_payroll_data.version = p_expected_version
  returning version into v_version;

  if v_version is null then
    raise exception 'Conflit de version : rechargez les données de paie.' using errcode = '40001';
  end if;
  return v_version;
end;
$$;

revoke all on function public.save_company_payroll_data(uuid, integer, jsonb) from public, anon;
grant execute on function public.save_company_payroll_data(uuid, integer, jsonb) to authenticated;

commit;
