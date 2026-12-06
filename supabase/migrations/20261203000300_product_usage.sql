begin;

create table public.product_usage_daily (
  reader_id uuid references public.beta_readers(id) on delete cascade,
  member_id uuid references auth.users(id) on delete cascade,
  subject_id uuid generated always as (coalesce(reader_id,member_id)) stored,
  event text not null,
  event_day date not null default timezone('Asia/Seoul',now())::date,
  check ((reader_id is not null and member_id is null and event = 'edition_opened')
    or (member_id is not null and reader_id is null and event in ('worksheet_generated','worksheet_reused','worksheet_print_clicked'))),
  primary key (subject_id,event,event_day)
);
alter table public.product_usage_daily enable row level security;
revoke all on public.product_usage_daily from public,anon,authenticated;
grant select,insert,delete on public.product_usage_daily to service_role;
create index product_usage_day_idx on public.product_usage_daily(event_day,event);
create index product_usage_reader_idx on public.product_usage_daily(reader_id) where reader_id is not null;
create index product_usage_member_idx on public.product_usage_daily(member_id) where member_id is not null;

create function public.record_product_usage(p_reader uuid,p_member uuid,p_event text) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  insert into public.product_usage_daily(reader_id,member_id,event) values (p_reader,p_member,p_event) on conflict do nothing;
  delete from public.product_usage_daily where event_day < timezone('Asia/Seoul',now())::date - 90;
end;
$$;

create function public.product_usage_overview() returns jsonb
language sql stable security invoker set search_path = '' as $$
  with bounds as (select timezone('Asia/Seoul',now())::date today),
  first_open as (
    select reader_id,min(event_day) as first_day from public.product_usage_daily
    where event = 'edition_opened' group by reader_id
  ), cohort as (
    select reader_id,first_day,first_day <= today-7 as mature from first_open,bounds
    where first_day >= today-29
  ), readers as (
    select count(*) first_opens, count(*) filter(where mature) denominator,
    count(*) filter(where mature and exists (
      select 1 from public.product_usage_daily d where d.subject_id=cohort.reader_id and d.event='edition_opened'
      and d.event_day > cohort.first_day and d.event_day <= cohort.first_day+7
    )) returned from cohort
  ), education as (
    select count(*) filter(where event='worksheet_generated') generated,
    count(*) filter(where event='worksheet_reused') reused,
    count(*) filter(where event='worksheet_print_clicked') print_clicked
    from public.product_usage_daily,bounds where event_day >= today-29 and member_id is not null
  )
  select jsonb_build_object('firstOpens',first_opens,'returnCohort',denominator,'returned',returned,
    'generated',generated,'reused',reused,'printClicked',print_clicked) from readers,education;
$$;

revoke all on function public.record_product_usage(uuid,uuid,text),public.product_usage_overview() from public,anon,authenticated;
grant execute on function public.record_product_usage(uuid,uuid,text),public.product_usage_overview() to service_role;
commit;
