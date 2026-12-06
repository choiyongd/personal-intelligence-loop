begin;
alter table public.beta_readers
  add column delivery_consent_version text,
  add column delivery_consented_at timestamptz,
  add column usage_measurement boolean not null default false;

create function public.confirm_reader_delivery(p_reader uuid,p_token_hash text,p_measurement boolean) returns boolean
language plpgsql security invoker set search_path = '' as $$
begin
  update public.beta_readers set email_confirmed_at = now(), delivery_enabled = true,
    confirm_token_hash = null, delivery_consent_version = '2026-12-03.mail.v1', delivery_consented_at = now(),
    usage_measurement = p_measurement is true, updated_at = now()
  where id = p_reader and email is not null and confirm_token_hash = p_token_hash
    and confirm_sent_at between now()-interval '48 hours' and now();
  return found;
end;
$$;
revoke all on function public.confirm_reader_delivery(uuid,text,boolean) from public,anon,authenticated;
grant execute on function public.confirm_reader_delivery(uuid,text,boolean) to service_role;

create function public.set_reader_measurement(p_reader uuid,p_enabled boolean) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  update public.beta_readers set usage_measurement = p_enabled is true
    where id = p_reader and email is not null and email_confirmed_at is not null;
  if p_enabled is not true then delete from public.product_usage_daily where reader_id = p_reader; end if;
end;
$$;
revoke all on function public.set_reader_measurement(uuid,boolean) from public,anon,authenticated;
grant execute on function public.set_reader_measurement(uuid,boolean) to service_role;

create or replace function public.record_product_usage(p_reader uuid,p_member uuid,p_event text) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if p_reader is not null then
    perform id from public.beta_readers where id=p_reader and usage_measurement and email_confirmed_at is not null for share;
    if not found then return; end if;
  end if;
  insert into public.product_usage_daily(reader_id,member_id,event) values (p_reader,p_member,p_event) on conflict do nothing;
  delete from public.product_usage_daily where event_day < timezone('Asia/Seoul',now())::date - 90;
end;
$$;
commit;
