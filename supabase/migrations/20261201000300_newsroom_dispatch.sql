alter table public.beta_issues add column if not exists dispatch_claimed_at timestamptz;

-- Make the server-only API grants explicit on projects that restrict new tables.
grant select, insert, update, delete on public.beta_readers, public.beta_issues to service_role;
grant select, insert, update on public.live_items, public.live_articles, public.live_runs to service_role;
grant usage, select on sequence public.live_items_id_seq, public.live_runs_id_seq to service_role;
