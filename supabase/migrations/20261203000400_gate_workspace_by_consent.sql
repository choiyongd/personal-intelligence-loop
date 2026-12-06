begin;

-- Activate after the application that directs existing members to the agreements is promoted.
-- The existing tenant policies and ingestion function use this shared membership helper.
create or replace function private.is_member(t uuid,owner_only boolean default false) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.member_consent_current() and exists (select 1 from public.memberships m where m.tenant_id = t
    and m.user_id = auth.uid() and (not owner_only or m.role = 'owner'));
$$;
create or replace function public.create_workspace(workspace_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare t uuid; u uuid := auth.uid();
begin
  if not private.member_consent_current() then raise exception 'Membership agreements required' using errcode='42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(u::text,0));
  if (select count(*) from public.memberships where user_id=u)>=5 then raise exception 'workspace quota exceeded'; end if;
  insert into public.tenants(name) values(trim(workspace_name)) returning id into t;
  insert into public.memberships values(t,u,'owner');
  insert into public.preferences(tenant_id) values(t);
  return t;
end;
$$;
commit;
