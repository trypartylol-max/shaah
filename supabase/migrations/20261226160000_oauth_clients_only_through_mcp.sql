-- "Connect with your account" (Supabase Auth OAuth 2.1 server) for AI assistants.
-- An OAuth access token has the same database access as the person's own session. SHAAH only wants
-- connected AIs to use the shaah-mcp function, which works with the service role. So any token that
-- carries client_id is refused by the Data API (tables, RPC, GraphQL) and by RLS (Realtime).
-- MUST be applied before the OAuth server is enabled. The app's own sessions have no client_id.
create or replace function public.shaah_block_oauth_clients()
returns void language plpgsql stable security invoker set search_path = '' as $$
begin
  if coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb ->> 'client_id' is not null then
    raise exception 'Connected apps must use the SHAAH connector' using errcode = '42501';
  end if;
end $$;
revoke all on function public.shaah_block_oauth_clients() from public;
grant execute on function public.shaah_block_oauth_clients() to anon, authenticated, service_role;

-- PostgREST runs this before every request.
alter role authenticator set pgrst.db_pre_request = 'public.shaah_block_oauth_clients';
notify pgrst, 'reload config';

-- Second lock, which also covers Realtime.
create policy shaah_no_oauth_clients on public.day_logs as restrictive for all to authenticated
  using ((select auth.jwt() ->> 'client_id') is null) with check ((select auth.jwt() ->> 'client_id') is null);
create policy shaah_no_oauth_clients on public.push_subscriptions as restrictive for all to authenticated
  using ((select auth.jwt() ->> 'client_id') is null) with check ((select auth.jwt() ->> 'client_id') is null);

-- To undo:
--   alter role authenticator reset pgrst.db_pre_request; notify pgrst, 'reload config';
--   drop policy shaah_no_oauth_clients on public.day_logs;
--   drop policy shaah_no_oauth_clients on public.push_subscriptions;
--   drop function public.shaah_block_oauth_clients();
