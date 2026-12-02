begin;
alter table public.live_runs drop constraint live_runs_step_check;
alter table public.live_runs add constraint live_runs_step_check
  check(step in ('collect','plan','write','beta_claim','beta_result'));
create unique index live_runs_single_beta_claim on public.live_runs(step) where step='beta_claim';
select cron.alter_job(job_id:=jobid,active:=false) from cron.job where active
  and jobname in ('loop-newsroom-daily','loop-newsroom-retry','loop-newsletter-dispatch');
commit;
