-- Local only. Run against a throwaway database that has auth.jwt()/auth.uid(), the API roles,
-- day_logs, push_subscriptions and the migration under test. Everything is rolled back.
begin;
insert into public.day_logs(user_id, date, data) values ('00000000-0000-0000-0000-00000000000a', '2026-01-01', '{}');
set local role authenticated;
do $$
declare n int;
begin
  -- The app's own session.
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
  perform public.shaah_block_oauth_clients();
  select count(*) into n from public.day_logs; assert n = 1, 'own session must read its day';
  update public.day_logs set data = '{"x":1}'; get diagnostics n = row_count; assert n = 1, 'own session must write its day';
  -- The same person through a connected AI's token.
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","client_id":"c1"}', true);
  begin perform public.shaah_block_oauth_clients(); assert false, 'must be refused';
  exception when insufficient_privilege then null; end;
  select count(*) into n from public.day_logs; assert n = 0, 'AI token must not read';
  update public.day_logs set data = '{}'; get diagnostics n = row_count; assert n = 0, 'AI token must not write';
  begin insert into public.day_logs(user_id, date, data) values ('00000000-0000-0000-0000-00000000000a', '2026-01-02', '{}');
    assert false, 'AI token must not insert';
  exception when insufficient_privilege then null; end;
  -- No token at all (anon requests, PostgREST without claims).
  perform set_config('request.jwt.claims', '', true);
  perform public.shaah_block_oauth_clients();
end $$;
rollback;
