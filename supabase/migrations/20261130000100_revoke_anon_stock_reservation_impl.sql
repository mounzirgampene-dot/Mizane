-- Defense in depth: internal stock reservation implementation is callable only through the authenticated public RPC wrapper.
REVOKE EXECUTE ON FUNCTION private.stock_reserve_linked_impl(uuid, uuid, uuid, uuid, numeric, text, text, text) FROM anon;
