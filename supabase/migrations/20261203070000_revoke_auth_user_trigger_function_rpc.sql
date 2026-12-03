-- This function is invoked by the auth.users trigger only.
-- It must not be callable directly through PostgREST RPC by anon/authenticated.
revoke all on function public.handle_new_auth_user() from public, anon, authenticated;
