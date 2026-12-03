-- Preserve the internal call made by the authenticated public RPC wrapper,
-- while keeping the implementation inaccessible to anon and PUBLIC.
GRANT EXECUTE ON FUNCTION private.stock_reserve_linked_impl(uuid, uuid, uuid, uuid, numeric, text, text, text) TO authenticated, service_role;
