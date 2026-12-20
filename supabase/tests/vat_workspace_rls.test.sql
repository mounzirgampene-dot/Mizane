begin;
create extension if not exists pgtap;
select plan(8);

insert into auth.users (id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data)
values
 ('43000000-0000-4000-8000-000000000001','authenticated','authenticated','vat-admin@example.invalid','',now(),'{"provider":"email","providers":["email"]}'::jsonb,'{}'::jsonb),
 ('43000000-0000-4000-8000-000000000002','authenticated','authenticated','vat-accountant@example.invalid','',now(),'{"provider":"email","providers":["email"]}'::jsonb,'{}'::jsonb),
 ('43000000-0000-4000-8000-000000000003','authenticated','authenticated','vat-reader@example.invalid','',now(),'{"provider":"email","providers":["email"]}'::jsonb,'{}'::jsonb),
 ('43000000-0000-4000-8000-000000000004','authenticated','authenticated','vat-other@example.invalid','',now(),'{"provider":"email","providers":["email"]}'::jsonb,'{}'::jsonb)
on conflict(id) do nothing;

insert into public.companies(id,legal_name,country_code,base_currency,accounting_standard,created_by)
values
 ('44000000-0000-4000-8000-000000000001','MIZANE TVA RLS Test','MA','MAD','CGNC','43000000-0000-4000-8000-000000000001'),
 ('44000000-0000-4000-8000-000000000002','MIZANE TVA Other Company','SN','XOF','SYSCOHADA','43000000-0000-4000-8000-000000000001')
on conflict(id) do nothing;

insert into public.company_memberships(company_id,user_id,role,status)
values
 ('44000000-0000-4000-8000-000000000001','43000000-0000-4000-8000-000000000001','admin','active'),
 ('44000000-0000-4000-8000-000000000001','43000000-0000-4000-8000-000000000002','accountant','active'),
 ('44000000-0000-4000-8000-000000000001','43000000-0000-4000-8000-000000000003','reader','active'),
 ('44000000-0000-4000-8000-000000000002','43000000-0000-4000-8000-000000000004','accountant','active')
on conflict(company_id,user_id) do update set role=excluded.role,status=excluded.status;

insert into public.company_vat_workspace(company_id,payload,version,created_by,updated_by)
values (
 '44000000-0000-4000-8000-000000000001',
 '{"schemaVersion":1,"importedDocuments":[],"importHistory":[],"declarations":[],"withholdings":[],"payments":[]}'::jsonb,
 1,'43000000-0000-4000-8000-000000000001','43000000-0000-4000-8000-000000000001'
)
on conflict(company_id) do update set payload=excluded.payload,version=1,created_by=excluded.created_by,updated_by=excluded.updated_by;

set local role authenticated;
select set_config('request.jwt.claim.sub','43000000-0000-4000-8000-000000000004',true);
select set_config('request.jwt.claim.role','authenticated',true);
select is(
 (select count(*)::integer from public.company_vat_workspace where company_id='44000000-0000-4000-8000-000000000001'),
 0,
 'Un membre d’une autre entreprise ne peut pas lire le registre TVA'
);

select set_config('request.jwt.claim.sub','43000000-0000-4000-8000-000000000003',true);
select set_config('request.jwt.claim.role','authenticated',true);
select is(
 (select count(*)::integer from public.company_vat_workspace where company_id='44000000-0000-4000-8000-000000000001'),
 1,
 'Le rôle Lecteur peut consulter le registre TVA de son entreprise'
);
select throws_ok(
 $q$select public.save_company_vat_workspace('44000000-0000-4000-8000-000000000001',1,'{"schemaVersion":1}'::jsonb)$q$,
 '42501','Accès au registre TVA refusé.',
 'Le rôle Lecteur ne peut pas modifier le registre TVA'
);

select set_config('request.jwt.claim.sub','43000000-0000-4000-8000-000000000002',true);
select set_config('request.jwt.claim.role','authenticated',true);
select is(
 (select count(*)::integer from public.company_vat_workspace where company_id='44000000-0000-4000-8000-000000000001'),
 1,
 'Le rôle Comptable peut consulter le registre TVA'
);
select is(
 public.save_company_vat_workspace('44000000-0000-4000-8000-000000000001',1,'{"schemaVersion":1,"importedDocuments":[{"id":"TEST-1"}]}'::jsonb),
 2,
 'Le rôle Comptable peut enregistrer et incrémenter la version'
);

select set_config('request.jwt.claim.sub','43000000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claim.role','authenticated',true);
select is(
 public.save_company_vat_workspace('44000000-0000-4000-8000-000000000001',2,'{"schemaVersion":1,"importedDocuments":[{"id":"ADMIN-1"}]}'::jsonb),
 3,
 'Le rôle Administrateur peut enregistrer le registre TVA'
);
select throws_ok(
 $q$select public.save_company_vat_workspace('44000000-0000-4000-8000-000000000001',1,'{"schemaVersion":1}'::jsonb)$q$,
 '40001','Conflit de version : rechargez le registre TVA.',
 'Une sauvegarde basée sur une ancienne version est refusée'
);
select throws_ok(
 $q$select public.save_company_vat_workspace('44000000-0000-4000-8000-000000000001',3,'[]'::jsonb)$q$,
 '22023','Contenu du registre TVA invalide ou trop volumineux.',
 'Le serveur refuse un payload qui n’est pas un objet JSON'
);

select * from finish();
rollback;
