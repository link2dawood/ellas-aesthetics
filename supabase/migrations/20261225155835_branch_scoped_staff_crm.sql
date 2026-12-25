create table ell_aesthetics_private.crm_staff_branches (
  staff_id uuid not null,
  branch text not null check (branch in ('Multan','Karachi','Bahawalpur')),
  access_role text not null check (access_role in ('viewer','operator')),
  primary key (staff_id,branch)
);
alter table ell_aesthetics_private.crm_staff_branches enable row level security;
revoke all on ell_aesthetics_private.crm_staff_branches from public,anon,authenticated,service_role,ellas_booking_mail;
grant usage on schema ell_aesthetics_private to authenticated;

-- Each branch explicitly manages one appointment capacity lane in the MVP.
create table ell_aesthetics_private.crm_slots (
  id uuid primary key default gen_random_uuid(),
  branch text not null check (branch in ('Multan','Karachi','Bahawalpur')),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  is_open boolean not null default true,
  booking_id uuid unique references ell_aesthetics_private.booking_ops(booking_id)
);
create index crm_slots_branch_time on ell_aesthetics_private.crm_slots(branch,starts_at) where is_open;
create table ell_aesthetics_private.crm_slot_events (
  event_id bigint generated always as identity primary key,
  slot_id uuid not null references ell_aesthetics_private.crm_slots(id),
  operation text not null check(operation in ('create','withdraw','assign','release')),
  staff_id uuid not null,
  created_at timestamptz not null default now()
);
alter table ell_aesthetics_private.crm_slots enable row level security;
alter table ell_aesthetics_private.crm_slot_events enable row level security;
revoke all on ell_aesthetics_private.crm_slots,ell_aesthetics_private.crm_slot_events from public,anon,authenticated,service_role,ellas_booking_mail;

-- Definers live in a schema that must not be exposed via the Supabase Data API.
-- JWT subject is set by PostgREST; client metadata is never used for permissions.
create function ell_aesthetics_private.crm_aal2() returns boolean
language sql stable security invoker set search_path='' as $$
  select coalesce(auth.jwt()->>'aal' = 'aal2',false) and exists (
    select 1 from auth.sessions ss where ss.user_id=auth.uid()
    and ss.id::text=auth.jwt()->>'session_id' and (ss.not_after is null or ss.not_after > statement_timestamp())
  )
$$;
revoke all on function ell_aesthetics_private.crm_aal2() from public,anon,authenticated,service_role,ellas_booking_mail;

create function ell_aesthetics_private.crm_list() returns jsonb
language sql stable security definer set search_path='' as $$
  select case when count(*)=0 then null else jsonb_build_object(
    'branches', jsonb_agg(jsonb_build_object('branch',s.branch,'role',s.access_role) order by s.branch),
    'slots',(select coalesce(jsonb_agg(to_jsonb(z) order by z.starts_at),'[]'::jsonb)
      from (select sl.id,sl.branch,sl.starts_at,sl.ends_at,sl.booking_id
        from ell_aesthetics_private.crm_slots sl
        join ell_aesthetics_private.crm_staff_branches sx on sx.branch=sl.branch and sx.staff_id=(select auth.uid())
        where sl.is_open and sl.ends_at>now() order by sl.starts_at limit 150) z),
    'bookings',(select coalesce(jsonb_agg(to_jsonb(q) order by q.created_at desc,q.reference),'[]'::jsonb)
      from (select b.id as reference,b.branch,b.name,b.email,b.phone,b.created_at,o.status
        from public.booking_intake b join ell_aesthetics_private.booking_ops o on o.booking_id=b.id
        join ell_aesthetics_private.crm_staff_branches x on x.branch=b.branch and x.staff_id=(select auth.uid())
        where b.state='submitted' order by b.created_at desc,b.id limit 100) q)) end
  from ell_aesthetics_private.crm_staff_branches s where s.staff_id=(select auth.uid()) and (select ell_aesthetics_private.crm_aal2());
$$;

create function ell_aesthetics_private.crm_transition(p_id uuid,p_expected text,p_next text) returns boolean
language plpgsql security definer set search_path='' as $$
declare actor uuid := auth.uid(); released uuid;
begin
  if not ell_aesthetics_private.crm_aal2() or p_expected is null or p_next is null or not ((p_expected='new' and p_next in ('contacted','cancelled')) or
          (p_expected='contacted' and p_next in ('cancelled','closed')) or
          (p_expected='confirmed' and p_next in ('cancelled','closed'))) then return false; end if;
  update ell_aesthetics_private.booking_ops o set status=p_next,updated_at=now()
  from public.booking_intake b join ell_aesthetics_private.crm_staff_branches s
    on s.branch=b.branch and s.staff_id=actor and s.access_role='operator'
  where b.id=p_id and b.state='submitted' and o.booking_id=b.id and o.status=p_expected;
  if not found then return false; end if;
  if p_expected='confirmed' and p_next='cancelled' then
    update ell_aesthetics_private.crm_slots set booking_id=null
      where booking_id=p_id and starts_at>now() returning id into released;
    if found then insert into ell_aesthetics_private.crm_slot_events(slot_id,operation,staff_id) values(released,'release',actor); end if;
  end if;
  insert into ell_aesthetics_private.booking_ops_events(booking_id,previous_status,next_status,changed_by)
    values(p_id,p_expected,p_next,actor::text);
  return true;
end;
$$;

create function public.crm_list() returns jsonb language sql stable security invoker set search_path='' as $$
  select ell_aesthetics_private.crm_list()
$$;
create function public.crm_transition(p_id uuid,p_expected text,p_next text) returns boolean
language sql security invoker set search_path='' as $$
  select ell_aesthetics_private.crm_transition(p_id,p_expected,p_next)
$$;
revoke all on function ell_aesthetics_private.crm_list(),ell_aesthetics_private.crm_transition(uuid,text,text),
  public.crm_list(),public.crm_transition(uuid,text,text) from public,anon,authenticated,service_role,ellas_booking_mail;
grant execute on function ell_aesthetics_private.crm_list(),ell_aesthetics_private.crm_transition(uuid,text,text),
  public.crm_list(),public.crm_transition(uuid,text,text) to authenticated;

create function ell_aesthetics_private.crm_slot_action(p_action text,p_branch text,p_id uuid,p_booking uuid,p_start timestamp,p_end timestamp)
returns boolean language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); st timestamptz; et timestamptz; sid uuid;
begin
  if not ell_aesthetics_private.crm_aal2() or not exists (
    select 1 from ell_aesthetics_private.crm_staff_branches where staff_id=actor and branch=p_branch and access_role='operator'
  ) then return false; end if;
  if p_action='create' then
    st:=p_start at time zone 'Asia/Karachi'; et:=p_end at time zone 'Asia/Karachi';
    if st is null or et is null or st<=now() or st>now()+interval '90 days' or et-st not between interval '5 minutes' and interval '4 hours' then return false; end if;
    -- Serialize opens per branch, including the case with no existing rows.
    perform pg_advisory_xact_lock(10721,case p_branch when 'Multan' then 1 when 'Karachi' then 2 else 3 end);
    if exists(select 1 from ell_aesthetics_private.crm_slots where branch=p_branch and is_open and starts_at<et and ends_at>st) then return false; end if;
    insert into ell_aesthetics_private.crm_slots(branch,starts_at,ends_at) values(p_branch,st,et) returning id into sid;
  elsif p_action='withdraw' then
    update ell_aesthetics_private.crm_slots set is_open=false
     where id=p_id and branch=p_branch and booking_id is null and is_open and starts_at>now() returning id into sid;
    if not found then return false; end if;
  elsif p_action='assign' then
    -- Lock booking before the slot, matching cancellation's lock order.
    perform 1 from ell_aesthetics_private.booking_ops o join public.booking_intake b on b.id=o.booking_id and b.state='submitted'
      where o.booking_id=p_booking and b.branch=p_branch and o.status='contacted' for update of o;
    if not found then return false; end if;
    update ell_aesthetics_private.crm_slots set booking_id=p_booking
     where id=p_id and branch=p_branch and booking_id is null and is_open and starts_at>now() returning id into sid;
    if not found then return false; end if;
    update ell_aesthetics_private.booking_ops set status='confirmed',updated_at=now() where booking_id=p_booking;
    insert into ell_aesthetics_private.booking_ops_events(booking_id,previous_status,next_status,changed_by)
      values(p_booking,'contacted','confirmed',actor::text);
  else return false;
  end if;
  insert into ell_aesthetics_private.crm_slot_events(slot_id,operation,staff_id) values(sid,p_action,actor);
  return true;
end;
$$;
create function public.crm_slot_action(p_action text,p_branch text,p_id uuid,p_booking uuid,p_start timestamp,p_end timestamp)
returns boolean language sql security invoker set search_path='' as $$
  select ell_aesthetics_private.crm_slot_action(p_action,p_branch,p_id,p_booking,p_start,p_end)
$$;
revoke all on function ell_aesthetics_private.crm_slot_action(text,text,uuid,uuid,timestamp,timestamp),
  public.crm_slot_action(text,text,uuid,uuid,timestamp,timestamp) from public,anon,authenticated,service_role,ellas_booking_mail;
grant execute on function ell_aesthetics_private.crm_slot_action(text,text,uuid,uuid,timestamp,timestamp),
  public.crm_slot_action(text,text,uuid,uuid,timestamp,timestamp) to authenticated;
