begin;

create table private.member_consents (
  user_id uuid primary key references auth.users(id) on delete cascade,
  terms_version text,
  privacy_version text,
  email_marketing boolean not null default false,
  sms_marketing boolean not null default false,
  sms_phone text check (sms_phone is null or sms_phone ~ '^\+8210[0-9]{8}$'),
  sms_verified boolean not null default false,
  check ((sms_phone is not null) = sms_marketing),
  check (not sms_verified or sms_marketing)
);

create table private.member_consent_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  purpose text not null check (purpose in ('terms','privacy','email_marketing','sms_marketing')),
  version text not null,
  accepted boolean not null,
  recorded_at timestamptz not null default clock_timestamp()
);
create index member_consent_events_user_idx on private.member_consent_events(user_id, id);
alter table private.member_consents enable row level security;
alter table private.member_consent_events enable row level security;
revoke all on private.member_consents, private.member_consent_events from public, anon, authenticated;

create function private.member_consent_state() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((select to_jsonb(c) - 'user_id' - 'sms_verified' from private.member_consents c where c.user_id = auth.uid()),'{}'::jsonb)
  where exists (select 1 from auth.users u where u.id = auth.uid() and not u.is_anonymous
    and u.email_confirmed_at is not null and u.deleted_at is null);
$$;

create function private.record_member_consents(p_version text, p_terms boolean, p_privacy boolean,
  p_email boolean, p_sms boolean, p_phone text) returns void
language plpgsql security definer set search_path = '' as $$
declare actor uuid := auth.uid();
  previous private.member_consents;
  current_version constant text := '2026-12-03.v1';
  verified_sms boolean;
begin
  select coalesce(u.phone_confirmed_at is not null and '+' || ltrim(u.phone, '+') = p_phone, false)
  into verified_sms from auth.users u where u.id = actor and not u.is_anonymous
    and u.email_confirmed_at is not null and u.deleted_at is null and (u.banned_until is null or u.banned_until <= now());
  if not found then raise exception 'Verified member required' using errcode = '42501'; end if;
  if p_version is distinct from current_version or p_email is null or p_sms is null
    or (p_sms and coalesce(p_phone, '') !~ '^\+8210[0-9]{8}$') then
    raise exception 'Invalid consent' using errcode = '22023';
  end if;
  insert into private.member_consents(user_id) values (actor) on conflict do nothing;
  select * into previous from private.member_consents where user_id = actor for update;
  if (previous.terms_version is distinct from current_version or previous.privacy_version is distinct from current_version)
    and (p_terms is not true or p_privacy is not true) then
    raise exception 'Required agreements missing' using errcode = '22023';
  end if;
  insert into private.member_consent_events(user_id,purpose,version,accepted)
    select actor, change.purpose, current_version, change.accepted from (values
      ('terms', true, previous.terms_version is distinct from current_version),
      ('privacy', true, previous.privacy_version is distinct from current_version),
      ('email_marketing', p_email, previous.terms_version is null or previous.email_marketing is distinct from p_email),
      ('sms_marketing', p_sms, previous.terms_version is null or previous.sms_marketing is distinct from p_sms
        or (p_sms and (previous.sms_phone is distinct from p_phone or previous.sms_verified is distinct from verified_sms)))
    ) as change(purpose,accepted,changed) where change.changed;
  update private.member_consents set terms_version = current_version, privacy_version = current_version,
    email_marketing = p_email, sms_marketing = p_sms,
    sms_phone = case when p_sms then p_phone end, sms_verified = p_sms and verified_sms
  where user_id = actor;
end;
$$;

create function public.member_consent_state() returns jsonb
language sql stable security invoker set search_path = '' as $$ select private.member_consent_state(); $$;
create function public.record_member_consents(p_version text, p_terms boolean, p_privacy boolean,
  p_email boolean, p_sms boolean, p_phone text) returns void
language sql security invoker set search_path = '' as $$
  select private.record_member_consents(p_version,p_terms,p_privacy,p_email,p_sms,p_phone);
$$;

revoke all on function private.member_consent_state(), public.member_consent_state(),
  private.record_member_consents(text,boolean,boolean,boolean,boolean,text),
  public.record_member_consents(text,boolean,boolean,boolean,boolean,text) from public, anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function private.member_consent_state(), public.member_consent_state(),
  private.record_member_consents(text,boolean,boolean,boolean,boolean,text),
  public.record_member_consents(text,boolean,boolean,boolean,boolean,text) to authenticated;

create function private.member_consent_current() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.member_consents c join auth.users u on u.id = c.user_id
    where c.user_id = auth.uid() and c.terms_version = '2026-12-03.v1' and c.privacy_version = '2026-12-03.v1'
      and not u.is_anonymous and u.email_confirmed_at is not null and u.deleted_at is null
      and (u.banned_until is null or u.banned_until <= now()));
$$;
revoke all on function private.member_consent_current() from public, anon, authenticated;

commit;
