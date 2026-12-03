-- Acquire the tenant stock lock before validating catalog state in reservation paths.
-- This ensures active flags cannot change between validation and reservation insertion.
CREATE OR REPLACE FUNCTION private.stock_reserve_impl(
  p_company_id uuid,
  p_operation_uid uuid,
  p_product_id uuid,
  p_warehouse_id uuid,
  p_quantity numeric,
  p_reference text DEFAULT ''::text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
declare
  v_actor uuid;
  v_existing public.stock_reservations%rowtype;
  v_balance numeric;
  v_reserved numeric;
begin
  v_actor := private.stock_assert_writer(p_company_id);
  if p_operation_uid is null
     or p_quantity is null
     or p_quantity <= 0
     or p_quantity::text in ('NaN','Infinity','-Infinity')
     or length(coalesce(p_reference,'')) > 120 then
    raise exception 'Réservation invalide.' using errcode='22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_company_id::text || ':stock', 0));

  if not exists (
    select 1 from public.stock_products p
    where p.company_id=p_company_id and p.id=p_product_id and p.active and p.product_type<>'service'
  ) or not exists (
    select 1 from public.stock_warehouses w
    where w.company_id=p_company_id and w.id=p_warehouse_id and w.active
  ) then
    raise exception 'Article ou entrepôt invalide pour la réservation.' using errcode='22023';
  end if;

  select * into v_existing
  from public.stock_reservations
  where company_id=p_company_id and operation_uid=p_operation_uid;
  if found then
    if v_existing.product_id<>p_product_id
       or v_existing.warehouse_id<>p_warehouse_id
       or v_existing.quantity<>p_quantity
       or v_existing.reference<>coalesce(p_reference,'') then
      raise exception 'operation_uid déjà utilisé avec une réservation différente.' using errcode='23505';
    end if;
    return jsonb_build_object('ok',true,'duplicate',true,'reservation_id',v_existing.id);
  end if;

  select quantity into v_balance
  from public.stock_balances
  where company_id=p_company_id and product_id=p_product_id and warehouse_id=p_warehouse_id
  for update;
  v_balance:=coalesce(v_balance,0);
  select coalesce(sum(quantity),0) into v_reserved
  from public.stock_reservations
  where company_id=p_company_id and product_id=p_product_id
    and warehouse_id=p_warehouse_id and status='active';
  if v_balance-v_reserved<p_quantity then
    raise exception 'Stock disponible insuffisant pour réserver.' using errcode='23514';
  end if;

  insert into public.stock_reservations(company_id,operation_uid,product_id,warehouse_id,quantity,reference,created_by)
  values(p_company_id,p_operation_uid,p_product_id,p_warehouse_id,p_quantity,coalesce(p_reference,''),v_actor)
  returning * into v_existing;
  insert into public.stock_audit_logs(company_id,actor_user_id,action,entity_type,entity_id)
  values(p_company_id,v_actor,'stock.reserved','stock_reservation',v_existing.id::text);
  return jsonb_build_object('ok',true,'reservation_id',v_existing.id);
end;
$function$;

CREATE OR REPLACE FUNCTION private.stock_reserve_linked_impl(
  p_company_id uuid,
  p_operation_uid uuid,
  p_product_id uuid,
  p_warehouse_id uuid,
  p_quantity numeric,
  p_reference text,
  p_source_type text,
  p_source_id text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
declare
  v_actor uuid;
  v_existing public.stock_reservations%rowtype;
  v_balance numeric;
  v_reserved numeric;
begin
  v_actor:=private.stock_assert_writer(p_company_id);
  if p_operation_uid is null or p_quantity is null or p_quantity<=0
     or p_quantity::text in ('NaN','Infinity','-Infinity')
     or length(coalesce(p_reference,''))>120
     or p_source_type<>'sales_invoice'
     or p_source_id is null or length(btrim(p_source_id)) not between 1 and 180 then
    raise exception 'Réservation liée invalide.' using errcode='22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_company_id::text||':stock',0));

  if not exists(
    select 1 from public.stock_products p
    where p.company_id=p_company_id and p.id=p_product_id and p.active and p.product_type<>'service'
  ) or not exists(
    select 1 from public.stock_warehouses w
    where w.company_id=p_company_id and w.id=p_warehouse_id and w.active
  ) then
    raise exception 'Article ou entrepôt invalide pour la réservation.' using errcode='22023';
  end if;

  select * into v_existing
  from public.stock_reservations
  where company_id=p_company_id and operation_uid=p_operation_uid;
  if found then
    if v_existing.product_id<>p_product_id
       or v_existing.warehouse_id<>p_warehouse_id
       or v_existing.quantity<>p_quantity
       or v_existing.reference<>coalesce(p_reference,'')
       or v_existing.source_type<>p_source_type
       or v_existing.source_id<>p_source_id then
      raise exception 'operation_uid déjà utilisé avec une réservation différente.' using errcode='23505';
    end if;
    return jsonb_build_object('ok',true,'duplicate',true,'reservation_id',v_existing.id);
  end if;

  select quantity into v_balance
  from public.stock_balances
  where company_id=p_company_id and product_id=p_product_id and warehouse_id=p_warehouse_id
  for update;
  v_balance:=coalesce(v_balance,0);
  select coalesce(sum(quantity),0) into v_reserved
  from public.stock_reservations
  where company_id=p_company_id and product_id=p_product_id
    and warehouse_id=p_warehouse_id and status='active';
  if v_balance-v_reserved<p_quantity then
    raise exception 'Stock disponible insuffisant pour réserver.' using errcode='23514';
  end if;

  insert into public.stock_reservations(
    company_id,operation_uid,product_id,warehouse_id,quantity,reference,created_by,source_type,source_id
  ) values(
    p_company_id,p_operation_uid,p_product_id,p_warehouse_id,p_quantity,
    coalesce(p_reference,''),v_actor,p_source_type,p_source_id
  ) returning * into v_existing;

  insert into public.stock_audit_logs(company_id,actor_user_id,action,entity_type,entity_id,details)
  values(
    p_company_id,v_actor,'stock.reserved','stock_reservation',v_existing.id::text,
    jsonb_build_object('source_type',p_source_type,'source_id',p_source_id,'quantity',p_quantity)
  );
  return jsonb_build_object('ok',true,'reservation_id',v_existing.id);
end;
$function$;
