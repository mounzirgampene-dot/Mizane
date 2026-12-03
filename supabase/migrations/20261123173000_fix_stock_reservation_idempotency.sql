-- Null-safe idempotency checks for linked reservation retries.
do $patch$
declare
  v_definition text;
  v_old_type text := 'v_existing.source_type<>p_source_type';
  v_old_id text := 'v_existing.source_id<>p_source_id';
begin
  select pg_get_functiondef(
    'private.stock_reserve_linked_impl(uuid,uuid,uuid,uuid,numeric,text,text,text)'::regprocedure
  ) into v_definition;
  if v_definition is null
     or position(v_old_type in v_definition)=0
     or position(v_old_id in v_definition)=0 then
    raise exception 'Correction idempotence impossible : comparaison de source introuvable.';
  end if;
  v_definition := replace(v_definition,v_old_type,'v_existing.source_type is distinct from p_source_type');
  v_definition := replace(v_definition,v_old_id,'v_existing.source_id is distinct from p_source_id');
  execute v_definition;
end
$patch$;
