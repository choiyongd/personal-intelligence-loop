begin;
alter table public.live_runs drop constraint live_runs_step_check;
alter table public.live_runs add constraint live_runs_step_check check (step in
  ('collect','plan','write','beta_claim','beta_result','beta_review','beta_mail_claim','beta_mail_result'));
create unique index live_runs_single_beta_mail on public.live_runs(step) where step='beta_mail_claim';

create function public.check_newsroom_beta_review() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare decision text;
begin
  if new.step not in ('beta_review','beta_mail_claim') then return new; end if;
  perform pg_advisory_xact_lock(hashtextextended('loop/newsroom/beta-review',0));
  if exists (select 1 from public.live_runs where step='beta_mail_claim') then
    raise exception 'Beta mailing already claimed' using errcode='23505';
  end if;
  if not exists (select 1 from public.live_runs where step='beta_result' and error is null) then
    raise exception 'Beta draft required' using errcode='23514';
  end if;
  if new.step='beta_review' then
    if coalesce(new.stats->>'decision','') not in ('approved','held') then
      raise exception 'Invalid beta review' using errcode='23514';
    end if;
  else
    select stats->>'decision' into decision from public.live_runs where step='beta_review' order by id desc limit 1;
    if decision is distinct from 'approved' then
      raise exception 'Approved beta review required' using errcode='23514';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.check_newsroom_beta_review() from public,anon,authenticated;
create trigger check_newsroom_beta_review before insert on public.live_runs
  for each row execute function public.check_newsroom_beta_review();
commit;
