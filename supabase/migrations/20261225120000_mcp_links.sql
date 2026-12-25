-- SHAAH MCP connector links. Each link is a long random token that lets an AI assistant
-- (Claude, ChatGPT…) read and log the days of ONE account through the shaah-mcp function.
-- Only the SHA-256 of the token is stored. A person can create and revoke their own links;
-- only the service role (the function) can turn a token into an account.
create table if not exists shaah_private.mcp_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  token_hash text not null unique,
  label text not null default 'AI',
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);
alter table shaah_private.mcp_links enable row level security;
revoke all on shaah_private.mcp_links from public, anon, authenticated;
create index if not exists mcp_links_user on shaah_private.mcp_links(user_id);

-- Token → account (service role only). Revoked or unknown tokens return null.
create or replace function public.shaah_mcp_owner(p_token text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  if p_token is null or p_token !~ '^shm_[0-9a-f]{48}$' then return null; end if;
  update shaah_private.mcp_links set last_used_at = now()
   where token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex') and revoked_at is null
   returning user_id into v;
  return v;
end $$;
revoke all on function public.shaah_mcp_owner(text) from public, anon, authenticated;
grant execute on function public.shaah_mcp_owner(text) to service_role;

-- A signed-in person creates a link for their own account. The token is returned once.
create or replace function public.shaah_mcp_create_link(p_label text default 'AI')
returns text language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_token text;
begin
  if v_uid is null then raise exception 'sign in required' using errcode = '42501'; end if;
  if (select count(*) from shaah_private.mcp_links where user_id = v_uid and revoked_at is null) >= 5 then
    raise exception 'too many links' using errcode = '54000';
  end if;
  v_token := 'shm_' || encode(extensions.gen_random_bytes(24), 'hex');
  insert into shaah_private.mcp_links(user_id, token_hash, label)
  values (v_uid, encode(extensions.digest(v_token, 'sha256'), 'hex'), left(coalesce(nullif(trim(p_label), ''), 'AI'), 40));
  return v_token;
end $$;
revoke all on function public.shaah_mcp_create_link(text) from public, anon;
grant execute on function public.shaah_mcp_create_link(text) to authenticated;

-- A signed-in person revokes all their links (every connected AI loses access at once).
create or replace function public.shaah_mcp_revoke_links()
returns integer language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  if auth.uid() is null then raise exception 'sign in required' using errcode = '42501'; end if;
  update shaah_private.mcp_links set revoked_at = now() where user_id = auth.uid() and revoked_at is null;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.shaah_mcp_revoke_links() from public, anon;
grant execute on function public.shaah_mcp_revoke_links() to authenticated;
