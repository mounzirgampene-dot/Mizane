-- Indexes de couverture pour les deux clés étrangères signalées par le linter Supabase.
-- Opération additive et non destructive ; aucun enregistrement n'est modifié.
create index if not exists accounting_company_storage_reservations_company_id_idx
  on private.accounting_company_storage_reservations (company_id);

create index if not exists accounting_document_cleanup_candidates_action_by_idx
  on public.accounting_document_cleanup_candidates (action_by)
  where action_by is not null;
