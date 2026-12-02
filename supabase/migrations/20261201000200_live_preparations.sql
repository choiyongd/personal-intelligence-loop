create table public.live_preparations (
  issue_date date primary key,
  lease_token uuid not null,
  lease_until timestamptz not null,
  status text not null check(status in ('running','ready','failed')),
  attempts smallint not null check(attempts between 1 and 3),
  published integer not null default 0 check(published >= 0),
  finished_at timestamptz,
  error text check(length(error)<=250)
);

alter table public.live_preparations enable row level security;
revoke all on public.live_preparations from public, anon, authenticated, pil_worker;
grant select, insert, update on public.live_preparations to service_role;
