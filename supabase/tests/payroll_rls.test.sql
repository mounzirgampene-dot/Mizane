begin;

create extension if not exists pgtap;

select plan(8);

insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data)
values
  ('41000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'payroll-admin@example.invalid', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb),
  ('41000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'payroll-accountant@example.invalid', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb),
  ('41000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'payroll-reader@example.invalid', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb),
  ('41000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'payroll-other-company@example.invalid', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb)
on conflict (id) do nothing;

insert into public.companies (id, legal_name, country_code, base_currency, accounting_standard, created_by)
values ('42000000-0000-4000-8000-000000000001', 'MIZANE Payroll RLS Test', 'MA', 'MAD', 'CGNC', '41000000-0000-4000-8000-000000000001')
on conflict (id) do nothing;

insert into public.companies (id, legal_name, country_code, base_currency, accounting_standard, created_by)
values ('42000000-0000-4000-8000-000000000002', 'MIZANE Payroll RLS Other Company', 'SN', 'XOF', 'SYSCOHADA', '41000000-0000-4000-8000-000000000001')
on conflict (id) do nothing;

insert into public.company_memberships (company_id, user_id, role, status)
values
  ('42000000-0000-4000-8000-000000000001', '41000000-0000-4000-8000-000000000001', 'admin', 'active'),
  ('42000000-0000-4000-8000-000000000001', '41000000-0000-4000-8000-000000000002', 'accountant', 'active'),
  ('42000000-0000-4000-8000-000000000001', '41000000-0000-4000-8000-000000000003', 'reader', 'active'),
  ('42000000-0000-4000-8000-000000000002', '41000000-0000-4000-8000-000000000004', 'accountant', 'active')
on conflict (company_id, user_id) do update set role = excluded.role, status = excluded.status;

insert into public.company_payroll_data (company_id, payload, version, created_by, updated_by)
values ('42000000-0000-4000-8000-000000000001', '{"employees":[],"runs":[]}'::jsonb, 1,
  '41000000-0000-4000-8000-000000000001', '41000000-0000-4000-8000-000000000001')
on conflict (company_id) do update set payload = excluded.payload, version = 1,
  created_by = excluded.created_by, updated_by = excluded.updated_by;

set local role authenticated;
select set_config('request.jwt.claim.sub', '41000000-0000-4000-8000-000000000004', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

select is(
  (select count(*)::integer from public.company_payroll_data where company_id = '42000000-0000-4000-8000-000000000001'),
  0,
  'Un comptable d’une autre société ne peut pas lire le coffre'
);

select throws_ok(
  $q$select public.save_company_payroll_data('42000000-0000-4000-8000-000000000001', 1, '{"employees":[]}'::jsonb)$q$,
  '42501',
  'Accès au coffre de paie refusé.',
  'Un comptable d’une autre société ne peut pas modifier le coffre'
);

select set_config('request.jwt.claim.sub', '41000000-0000-4000-8000-000000000003', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

select is(
  (select count(*)::integer from public.company_payroll_data where company_id = '42000000-0000-4000-8000-000000000001'),
  0,
  'Le rôle lecteur ne peut pas lire les données salariales'
);

select throws_ok(
  $q$select public.save_company_payroll_data('42000000-0000-4000-8000-000000000001', 1, '{"employees":[]}'::jsonb)$q$,
  '42501',
  'Accès au coffre de paie refusé.',
  'Le rôle lecteur ne peut pas modifier les données salariales'
);

select set_config('request.jwt.claim.sub', '41000000-0000-4000-8000-000000000002', true);

select is(
  (select count(*)::integer from public.company_payroll_data where company_id = '42000000-0000-4000-8000-000000000001'),
  1,
  'Le rôle comptable autorisé peut lire le coffre de paie'
);

select is(
  public.save_company_payroll_data('42000000-0000-4000-8000-000000000001', 1, '{"employees":[{"employeeNo":"TEST-1"}]}'::jsonb),
  2,
  'La sauvegarde comptable incrémente la version de manière atomique'
);

select set_config('request.jwt.claim.sub', '41000000-0000-4000-8000-000000000001', true);

select is(
  public.save_company_payroll_data('42000000-0000-4000-8000-000000000001', 2, '{"employees":[{"employeeNo":"ADMIN-TEST"}]}'::jsonb),
  3,
  'L’administrateur actif peut enregistrer la paie'
);

select throws_ok(
  $q$select public.save_company_payroll_data('42000000-0000-4000-8000-000000000001', 1, '{"employees":[]}'::jsonb)$q$,
  '40001',
  'Conflit de version : rechargez les données de paie.',
  'Une version périmée est refusée'
);

select * from finish();
rollback;
