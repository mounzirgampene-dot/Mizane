-- MIZANE — durcissement de la table interne de déduplication des alertes périodiques.
-- Les seuls consommateurs sont les fonctions SECURITY DEFINER appartenant à postgres
-- et le job pg_cron exécuté par postgres. Aucun accès client n'est requis.

begin;

alter table private.company_financial_alert_runs enable row level security;
alter table private.company_financial_alert_runs force row level security;

revoke all on table private.company_financial_alert_runs
  from public, anon, authenticated, service_role;

comment on table private.company_financial_alert_runs is
  'Table interne de déduplication des contrôles périodiques financiers. RLS forcé ; accès réservé aux traitements internes détenus par postgres. Aucune policy client intentionnellement définie.';

commit;
