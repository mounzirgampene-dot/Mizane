create policy accounting_document_cleanup_candidates_service_role
  on public.accounting_document_cleanup_candidates
  for all to service_role
  using (true)
  with check (true);
