create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

create or replace function private.enqueue_loop_newsroom(task text) returns bigint
language plpgsql security invoker set search_path='' as $$
declare
  token text;
  origin text;
  endpoint text;
begin
  endpoint:=case task when 'prepare' then '/api/live?step=prepare' when 'dispatch' then '/api/dispatch' end;
  if endpoint is null then raise exception 'Unknown newsroom task'; end if;
  select decrypted_secret into token from vault.decrypted_secrets where name='loop_newsroom_scheduler';
  select decrypted_secret into origin from vault.decrypted_secrets where name='loop_newsroom_origin';
  if token is null or origin is null then raise exception 'Newsroom scheduler configuration missing'; end if;
  return net.http_post(url:=rtrim(origin,'/')||endpoint,
    headers:=jsonb_build_object('Authorization','Bearer '||token,'Content-Type','application/json'),
    timeout_milliseconds:=290000);
end
$$;
revoke all on function private.enqueue_loop_newsroom(text) from public, anon, authenticated, service_role, pil_worker;

-- Named schedules are replaced in place when re-applied by the provisioning owner.
select cron.schedule('loop-newsroom-daily','5,25 15 * * *',$job$select private.enqueue_loop_newsroom('prepare');$job$);
select cron.schedule('loop-newsroom-retry','25 20 * * *',$job$select private.enqueue_loop_newsroom('prepare');$job$);
select cron.schedule('loop-newsletter-dispatch','10,30,50 * * * *',$job$select private.enqueue_loop_newsroom('dispatch');$job$);
