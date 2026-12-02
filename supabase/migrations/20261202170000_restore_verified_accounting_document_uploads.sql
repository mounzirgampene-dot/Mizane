-- MIZANE — Rétablit la preuve serveur pour les fichiers déposés par la fonction Edge.
-- Le dépôt utilise la clé service_role ; l'objet Storage peut donc ne pas porter
-- owner_id = auth.uid(). Le marqueur à durée courte, émis exclusivement par
-- register_accounting_document_upload_verification (service_role), prouve le lien.
begin;

create or replace function private.validate_accounting_document_storage_object()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_object storage.objects%rowtype;
  v_size_text text;
  v_verified boolean := false;
begin
  if auth.uid() is null or new.uploaded_by is distinct from auth.uid() then
    raise exception 'Le justificatif doit être déposé par l’utilisateur authentifié.'
      using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.company_memberships m
    where m.company_id = new.company_id
      and m.user_id = auth.uid()
      and m.status = 'active'
      and m.role = any(array['admin','accountant']::public.company_role[])
  ) then
    raise exception 'Seuls les administrateurs et comptables actifs peuvent enregistrer un justificatif.'
      using errcode = '42501';
  end if;

  if new.storage_path is null
     or pg_catalog.length(new.storage_path) - pg_catalog.length(pg_catalog.replace(new.storage_path, '/', '')) <> 2
     or pg_catalog.split_part(new.storage_path, '/', 1) <> new.company_id::text
     or pg_catalog.split_part(new.storage_path, '/', 2) <> new.id::text
     or pg_catalog.split_part(new.storage_path, '/', 3) = ''
     or pg_catalog.split_part(new.storage_path, '/', 3) in ('.','..') then
    raise exception 'Chemin du justificatif invalide.'
      using errcode = '22023';
  end if;

  select *
    into v_object
  from storage.objects o
  where o.bucket_id = 'accounting-evidence'
    and o.name = new.storage_path;

  if not found then
    raise exception 'Le fichier doit être déposé dans le coffre privé avant l’enregistrement de ses métadonnées.'
      using errcode = '23503';
  end if;

  v_size_text := v_object.metadata->>'size';
  if v_size_text is null or v_size_text !~ '^[0-9]+$'
     or v_size_text::bigint <> new.file_size
     or v_object.metadata->>'mimetype' is distinct from new.mime_type then
    raise exception 'Les métadonnées du justificatif ne correspondent pas au fichier réellement déposé.'
      using errcode = '23514';
  end if;

  if v_object.owner_id is distinct from auth.uid()::text then
    delete from private.accounting_document_upload_verifications v
    where v.bucket_id = 'accounting-evidence'
      and v.object_path = new.storage_path
      and v.company_id = new.company_id
      and v.document_id = new.id
      and v.actor_id = auth.uid()
      and v.file_size = new.file_size
      and v.mime_type = new.mime_type
      and v.expires_at > pg_catalog.clock_timestamp()
    returning true into v_verified;

    if not coalesce(v_verified, false) then
      raise exception 'Le fichier doit provenir du processus de dépôt sécurisé.'
        using errcode = '42501';
    end if;
  else
    delete from private.accounting_document_upload_verifications v
    where v.bucket_id = 'accounting-evidence'
      and v.object_path = new.storage_path
      and v.company_id = new.company_id
      and v.document_id = new.id
      and v.actor_id = auth.uid();
  end if;

  return new;
end;
$function$;

revoke all on function private.validate_accounting_document_storage_object() from public, anon, authenticated;

drop trigger if exists accounting_documents_validate_storage_object on public.accounting_documents;
create trigger accounting_documents_validate_storage_object
before insert on public.accounting_documents
for each row execute function private.validate_accounting_document_storage_object();

commit;
