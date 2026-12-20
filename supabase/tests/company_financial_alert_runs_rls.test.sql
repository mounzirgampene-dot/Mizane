begin;
create extension if not exists pgtap;
select plan(8);

select ok(
  (select relrowsecurity and relforcerowsecurity
   from pg_class where oid='private.company_financial_alert_runs'::regclass),
  'La table interne active et force RLS'
);
select ok(
  not has_table_privilege('anon','private.company_financial_alert_runs','select'),
  'Le rôle anon ne peut pas lire la table interne'
);
select ok(
  not has_table_privilege('authenticated','private.company_financial_alert_runs','select'),
  'Le rôle authenticated ne peut pas lire la table interne'
);
select ok(
  not has_table_privilege('service_role','private.company_financial_alert_runs','select'),
  'Le rôle service_role ne peut pas lire la table interne'
);
select ok(
  not has_table_privilege('anon','private.company_financial_alert_runs','insert')
  and not has_table_privilege('authenticated','private.company_financial_alert_runs','insert')
  and not has_table_privilege('service_role','private.company_financial_alert_runs','insert'),
  'Aucun rôle API ne peut insérer dans la table interne'
);
select is(
  (select count(*)::integer from pg_policies
   where schemaname='private' and tablename='company_financial_alert_runs'),
  0,
  'Aucune policy client : table réservée aux traitements internes'
);
select ok(
  (select pg_get_userbyid(proowner)='postgres' and prosecdef
   from pg_proc where oid='private.run_financial_alert_checks()'::regprocedure),
  'Le traitement périodique reste SECURITY DEFINER et détenu par postgres'
);
select ok(
  exists(select 1 from cron.job
   where jobname='mizane-financial-alerts-hourly'
     and username='postgres'
     and command='select private.run_financial_alert_checks();'),
  'Le job cron continue de s’exécuter sous postgres'
);

select * from finish();
rollback;
