-- Remove PostgreSQL's default PUBLIC EXECUTE grant from the internal implementation.
-- The authenticated role retains its explicit grant for the public RPC wrapper.
REVOKE EXECUTE ON FUNCTION private.stock_reserve_linked_impl(uuid, uuid, uuid, uuid, numeric, text, text, text) FROM PUBLIC, anon;
