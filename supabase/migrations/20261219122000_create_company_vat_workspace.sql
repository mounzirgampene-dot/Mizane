-- MIZANE TVA — coffre cloud versionné par entreprise.
-- Les lecteurs peuvent consulter les données TVA ; seuls admin/comptable peuvent les modifier.

begin;

create table if not exists public.company_vat_workspace (
  company_id uuid primary key references public.companies(id) on delete cascade,
  payload jsonb not null default '{"schemaVersion":1,"importedDocuments":[],"importHistory":[],"declarations":[],"withholdings":[],"payments":[]}'::jsonb
    check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 10485760),
  version integer not null default 1 check (version > 0),
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists company_vat_workspace_updated_idx
  on public.company_vat_workspace (updated_at desc);

alter table public.company_vat_workspace enable row level security;
alter table public.company_vat_workspace force row level security;

grant select, insert, update on public.company_vat_workspace to authenticated;
revoke all on public.company_vat_workspace from anon;

create policy company_vat_workspace_select_member on public.company_vat_workspace
  for select to authenticated
  using (private.is_active_company_member(company_id));

create policy company_vat_workspace_insert_authorized on public.company_vat_workspace
  for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and updated_by = (select auth.uid())
    and private.has_company_role(company_id, array['admin','accountant']::public.company_role[])
  );

create policy company_vat_workspace_update_authorized on public.company_vat_workspace
  for update to authenticated
  using (private.has_company_role(company_id, array['admin','accountant']::public.company_role[]))
  with check (
    updated_by = (select auth.uid())
    and private.has_company_role(company_id, array['admin','accountant']::public.company_role[])
  );

create or replace function public.save_company_vat_workspace(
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
    raise exception 'Accès au registre TVA refusé.' using errcode = '42501';
  end if;
  if p_expected_version is null or p_expected_version < 0 then
    raise exception 'Version du registre TVA invalide.' using errcode = '22023';
  end if;
  if p_expected_version > 0 and not exists (
    select 1 from public.company_vat_workspace w where w.company_id = p_company_id
  ) then
    raise exception 'Conflit de version : rechargez le registre TVA.' using errcode = '40001';
  end if;
  if p_payload is null or jsonb_typeof(p_payload) <> 'object'
     or octet_length(p_payload::text) > 10485760 then
    raise exception 'Contenu du registre TVA invalide ou trop volumineux.' using errcode = '22023';
  end if;

  insert into public.company_vat_workspace (
    company_id, payload, version, created_by, updated_by
  ) values (
    p_company_id, p_payload, 1, v_user_id, v_user_id
  )
  on conflict (company_id) do update
    set payload = excluded.payload,
        version = public.company_vat_workspace.version + 1,
        updated_by = v_user_id,
        updated_at = now()
    where public.company_vat_workspace.version = p_expected_version
  returning version into v_version;

  if v_version is null then
    raise exception 'Conflit de version : rechargez le registre TVA.' using errcode = '40001';
  end if;
  return v_version;
end;
$$;

revoke all on function public.save_company_vat_workspace(uuid, integer, jsonb) from public, anon;
grant execute on function public.save_company_vat_workspace(uuid, integer, jsonb) to authenticated;

comment on table public.company_vat_workspace is
  'Registre TVA cloud par entreprise. Lecture pour tout membre actif ; écriture réservée aux administrateurs et comptables. Versionnement optimiste.';
comment on function public.save_company_vat_workspace(uuid, integer, jsonb) is
  'Sauvegarde atomique du registre TVA avec contrôle de rôle et version attendue.';

commit;
