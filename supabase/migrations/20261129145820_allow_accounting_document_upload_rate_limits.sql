alter table private.mizane_rate_limit_buckets
  drop constraint if exists mizane_rate_limit_buckets_action_check;
alter table private.mizane_rate_limit_buckets
  add constraint mizane_rate_limit_buckets_action_check
  check (action = any (array['create_company'::text, 'create_invitation'::text, 'upload_accounting_document'::text]));