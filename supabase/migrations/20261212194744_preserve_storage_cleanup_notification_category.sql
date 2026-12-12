-- MIZANE — Préserver la catégorie des notifications de nettoyage du stockage.
-- La migration des alertes financières ajoute la catégorie financial sans supprimer
-- la catégorie storage_cleanup déjà utilisée par le centre de notifications.

alter table public.accounting_notifications
  drop constraint if exists accounting_notifications_category_check;

alter table public.accounting_notifications
  add constraint accounting_notifications_category_check
  check (category in ('error','suspicious','storage_cleanup','financial'));
