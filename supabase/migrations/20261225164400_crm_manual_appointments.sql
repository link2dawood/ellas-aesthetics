-- Staff-originated appointments are real internal records, not fabricated public intake.
create table ell_aesthetics_private.crm_manual_requests (
 id uuid primary key,
 client_id uuid not null,
 branch text not null,
 status text not null default 'new' check(status in ('new','contacted','confirmed','cancelled','closed')),
 consent_version text not null check(consent_version='manual-appointment-v1'),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 foreign key(client_id,branch) references ell_aesthetics_private.crm_clients(id,branch),
 unique(id,branch)
);
create index crm_manual_request_branch_status on ell_aesthetics_private.crm_manual_requests(branch,status,created_at desc);
create table ell_aesthetics_private.crm_manual_events (
 id bigint generated always as identity primary key,
 request_id uuid not null references ell_aesthetics_private.crm_manual_requests(id),
 actor uuid not null,
 previous_status text,
 next_status text not null,
 created_at timestamptz not null default now()
);
alter table ell_aesthetics_private.crm_manual_requests enable row level security;
alter table ell_aesthetics_private.crm_manual_events enable row level security;
revoke all on ell_aesthetics_private.crm_manual_requests,ell_aesthetics_private.crm_manual_events from public,anon,authenticated,service_role,ellas_booking_mail;
alter table ell_aesthetics_private.crm_slots add column manual_request_id uuid unique;
alter table ell_aesthetics_private.crm_slots add foreign key(manual_request_id,branch) references ell_aesthetics_private.crm_manual_requests(id,branch);
alter table ell_aesthetics_private.crm_slots add check(booking_id is null or manual_request_id is null);

-- Single unified appointment relation: the existing GiST doctor overlap guard and active-slot
-- uniqueness now protect both appointment origins. Existing online FK remains unique.
alter table ell_aesthetics_private.crm_reminder_queue drop constraint crm_reminder_queue_booking_id_fkey;
alter table ell_aesthetics_private.crm_doctor_appointments drop constraint crm_doctor_appointments_pkey;
alter table ell_aesthetics_private.crm_doctor_appointments add column id uuid not null default gen_random_uuid() primary key;
alter table ell_aesthetics_private.crm_doctor_appointments alter column booking_id drop not null;
alter table ell_aesthetics_private.crm_doctor_appointments add unique(booking_id);
alter table ell_aesthetics_private.crm_doctor_appointments add column manual_request_id uuid unique;
alter table ell_aesthetics_private.crm_doctor_appointments add foreign key(manual_request_id,branch) references ell_aesthetics_private.crm_manual_requests(id,branch);
alter table ell_aesthetics_private.crm_doctor_appointments add check ((booking_id is null) <> (manual_request_id is null));
alter table ell_aesthetics_private.crm_reminder_queue add foreign key(booking_id) references ell_aesthetics_private.crm_doctor_appointments(booking_id);
alter table ell_aesthetics_private.crm_reminder_queue alter column booking_id drop not null;
alter table ell_aesthetics_private.crm_reminder_queue add column manual_request_id uuid references ell_aesthetics_private.crm_doctor_appointments(manual_request_id);
alter table ell_aesthetics_private.crm_reminder_queue add unique(manual_request_id,appointment_start);
alter table ell_aesthetics_private.crm_reminder_queue add check ((booking_id is null) <> (manual_request_id is null));
alter table ell_aesthetics_private.crm_calendar_events add column manual_request_id uuid references ell_aesthetics_private.crm_manual_requests(id);
alter table ell_aesthetics_private.crm_calendar_events add check (booking_id is null or manual_request_id is null);

create function ell_aesthetics_private.crm_manual_create(p_branch text,p_id uuid,p_client uuid,p_consent boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();
begin
 if not ell_aesthetics_private.crm_aal2() or p_id is null or p_consent is distinct from true or not exists(
 select 1 from ell_aesthetics_private.crm_staff_branches where staff_id=actor and branch=p_branch and access_role='operator'
 ) or not exists(select 1 from ell_aesthetics_private.crm_clients where id=p_client and branch=p_branch) then return false; end if;
 insert into ell_aesthetics_private.crm_manual_requests(id,client_id,branch,consent_version)
 values(p_id,p_client,p_branch,'manual-appointment-v1') on conflict(id) do nothing;
 if found then insert into ell_aesthetics_private.crm_manual_events(request_id,actor,next_status) values(p_id,actor,'new'); return true; end if;
 return exists(select 1 from ell_aesthetics_private.crm_manual_requests where id=p_id and client_id=p_client and branch=p_branch);
end; $$;
create function ell_aesthetics_private.crm_manual_change(p_branch text,p_id uuid,p_expected text,p_next text)
returns boolean language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();
begin
 if not ell_aesthetics_private.crm_aal2() or p_expected is null or p_next is null or not exists(
 select 1 from ell_aesthetics_private.crm_staff_branches where staff_id=actor and branch=p_branch and access_role='operator'
 ) or not ((p_expected='new' and p_next in ('contacted','cancelled')) or (p_expected='contacted' and p_next in ('cancelled','closed'))) then return false; end if;
 update ell_aesthetics_private.crm_manual_requests set status=p_next,updated_at=now() where id=p_id and branch=p_branch and status=p_expected;
 if not found then return false; end if;
 insert into ell_aesthetics_private.crm_manual_events(request_id,actor,previous_status,next_status) values(p_id,actor,p_expected,p_next);
 return true;
end; $$;

create function ell_aesthetics_private.crm_manual_doctor_book(p_action text,p_branch text,p_doctor uuid,p_request uuid,p_slot uuid,p_expected_slot uuid)
returns boolean language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); target ell_aesthetics_private.crm_slots%rowtype; previous ell_aesthetics_private.crm_doctor_appointments%rowtype; current_status text;
begin
 if not ell_aesthetics_private.crm_aal2() or p_doctor is null or p_request is null or p_slot is null or not exists(
 select 1 from ell_aesthetics_private.crm_staff_branches s join ell_aesthetics_private.crm_doctor_branches b on b.branch=s.branch
 join ell_aesthetics_private.crm_doctors d on d.id=b.doctor_id and d.active
 where s.staff_id=actor and s.access_role='operator' and s.branch=p_branch and b.doctor_id=p_doctor
 ) then return false; end if;
 perform ell_aesthetics_private.crm_lock_doctor(p_doctor);
 select status into current_status from ell_aesthetics_private.crm_manual_requests where id=p_request and branch=p_branch for update;
 if not found then return false; end if;
 if p_action='book' then
   if current_status<>'contacted' or p_expected_slot is not null then return false; end if;
 elsif p_action='reschedule' then
   select * into previous from ell_aesthetics_private.crm_doctor_appointments where manual_request_id=p_request for update;
   if not found or current_status<>'confirmed' or previous.state<>'scheduled' or previous.doctor_id<>p_doctor or previous.branch<>p_branch
    or previous.slot_id is distinct from p_expected_slot or previous.starts_at<=now() or previous.slot_id=p_slot then return false; end if;
 else return false; end if;
 perform 1 from ell_aesthetics_private.crm_slots where id in(p_slot,p_expected_slot) order by id for update;
 select * into target from ell_aesthetics_private.crm_slots where id=p_slot and branch=p_branch and is_open and booking_id is null and manual_request_id is null and starts_at>now();
 if not found then return false; end if;
 if not exists(select 1 from ell_aesthetics_private.crm_doctor_windows w where w.doctor_id=p_doctor and w.branch=p_branch and w.active
  and w.starts_at<=target.starts_at and w.ends_at>=target.ends_at) then return false; end if;
 if exists(select 1 from ell_aesthetics_private.crm_doctor_appointments a where a.doctor_id=p_doctor and a.state='scheduled'
  and a.manual_request_id is distinct from p_request and a.starts_at<target.ends_at and a.ends_at>target.starts_at) then return false; end if;
 if p_action='book' then
   update ell_aesthetics_private.crm_slots set manual_request_id=p_request where id=p_slot;
   insert into ell_aesthetics_private.crm_doctor_appointments(manual_request_id,slot_id,doctor_id,branch,starts_at,ends_at,state)
    values(p_request,p_slot,p_doctor,p_branch,target.starts_at,target.ends_at,'scheduled');
   update ell_aesthetics_private.crm_manual_requests set status='confirmed',updated_at=now() where id=p_request;
   insert into ell_aesthetics_private.crm_manual_events(request_id,actor,previous_status,next_status) values(p_request,actor,'contacted','confirmed');
 else
   if not exists(select 1 from ell_aesthetics_private.crm_slots where id=p_expected_slot and branch=p_branch and manual_request_id=p_request and is_open) then return false; end if;
   update ell_aesthetics_private.crm_slots set manual_request_id=null where id=p_expected_slot;
   update ell_aesthetics_private.crm_slots set manual_request_id=p_request where id=p_slot;
   update ell_aesthetics_private.crm_doctor_appointments set slot_id=p_slot,starts_at=target.starts_at,ends_at=target.ends_at,updated_at=now() where manual_request_id=p_request;
   update ell_aesthetics_private.crm_manual_requests set updated_at=now() where id=p_request;
   update ell_aesthetics_private.crm_reminder_queue set state='superseded' where manual_request_id=p_request and state='queued';
 end if;
 insert into ell_aesthetics_private.crm_calendar_events(branch,doctor_id,manual_request_id,old_slot_id,new_slot_id,operation,actor)
 values(p_branch,p_doctor,p_request,p_expected_slot,p_slot,p_action,actor);
 return true;
end; $$;
create function ell_aesthetics_private.crm_manual_close(p_branch text,p_request uuid,p_expected_slot uuid,p_next text)
returns boolean language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); a ell_aesthetics_private.crm_doctor_appointments%rowtype;
begin
 if not ell_aesthetics_private.crm_aal2() or p_next is null or p_next not in('cancelled','closed') or not exists(
 select 1 from ell_aesthetics_private.crm_staff_branches where staff_id=actor and branch=p_branch and access_role='operator'
 ) then return false; end if;
 perform 1 from ell_aesthetics_private.crm_manual_requests where id=p_request and branch=p_branch and status='confirmed' for update;
 if not found then return false; end if;
 select * into a from ell_aesthetics_private.crm_doctor_appointments where manual_request_id=p_request and branch=p_branch and slot_id=p_expected_slot and state='scheduled' for update;
 if not found then return false; end if;
 update ell_aesthetics_private.crm_doctor_appointments set state=p_next,updated_at=now() where id=a.id;
 if p_next='cancelled' and a.starts_at>now() then update ell_aesthetics_private.crm_slots set manual_request_id=null where id=a.slot_id and manual_request_id=p_request; end if;
 update ell_aesthetics_private.crm_manual_requests set status=p_next,updated_at=now() where id=p_request;
 update ell_aesthetics_private.crm_reminder_queue set state='superseded' where manual_request_id=p_request and state='queued';
 insert into ell_aesthetics_private.crm_manual_events(request_id,actor,previous_status,next_status) values(p_request,actor,'confirmed',p_next);
 insert into ell_aesthetics_private.crm_calendar_events(branch,doctor_id,manual_request_id,old_slot_id,operation,actor)
  values(p_branch,a.doctor_id,p_request,a.slot_id,case p_next when 'cancelled' then 'cancel' else 'close' end,actor);
 return true;
end; $$;
create function ell_aesthetics_private.crm_manual_list(p_branch text) returns jsonb
language sql stable security definer set search_path='' as $$
 select case when ell_aesthetics_private.crm_aal2() and exists(select 1 from ell_aesthetics_private.crm_staff_branches where staff_id=auth.uid() and branch=p_branch)
 then coalesce((select jsonb_agg(to_jsonb(r) order by r.created_at desc,r.id) from
 (select id,client_id,branch,status,created_at,updated_at from ell_aesthetics_private.crm_manual_requests where branch=p_branch order by created_at desc,id limit 100)r),'[]'::jsonb)
 else null end
$$;
create function public.crm_manual_create(p_branch text,p_id uuid,p_client uuid,p_consent boolean) returns boolean language sql security invoker set search_path='' as $$
 select ell_aesthetics_private.crm_manual_create(p_branch,p_id,p_client,p_consent) $$;
create function public.crm_manual_change(p_branch text,p_id uuid,p_expected text,p_next text) returns boolean language sql security invoker set search_path='' as $$
 select ell_aesthetics_private.crm_manual_change(p_branch,p_id,p_expected,p_next) $$;
create function public.crm_manual_doctor_book(p_action text,p_branch text,p_doctor uuid,p_request uuid,p_slot uuid,p_expected_slot uuid) returns boolean language sql security invoker set search_path='' as $$
 select ell_aesthetics_private.crm_manual_doctor_book(p_action,p_branch,p_doctor,p_request,p_slot,p_expected_slot) $$;
create function public.crm_manual_close(p_branch text,p_request uuid,p_expected_slot uuid,p_next text) returns boolean language sql security invoker set search_path='' as $$
 select ell_aesthetics_private.crm_manual_close(p_branch,p_request,p_expected_slot,p_next) $$;
create function public.crm_manual_list(p_branch text) returns jsonb language sql stable security invoker set search_path='' as $$
 select ell_aesthetics_private.crm_manual_list(p_branch) $$;
revoke all on function ell_aesthetics_private.crm_manual_create(text,uuid,uuid,boolean),public.crm_manual_create(text,uuid,uuid,boolean),
ell_aesthetics_private.crm_manual_change(text,uuid,text,text),public.crm_manual_change(text,uuid,text,text),
ell_aesthetics_private.crm_manual_doctor_book(text,text,uuid,uuid,uuid,uuid),public.crm_manual_doctor_book(text,text,uuid,uuid,uuid,uuid),
ell_aesthetics_private.crm_manual_close(text,uuid,uuid,text),public.crm_manual_close(text,uuid,uuid,text),
ell_aesthetics_private.crm_manual_list(text),public.crm_manual_list(text) from public,anon,authenticated,service_role,ellas_booking_mail;
grant execute on function ell_aesthetics_private.crm_manual_create(text,uuid,uuid,boolean),public.crm_manual_create(text,uuid,uuid,boolean),
ell_aesthetics_private.crm_manual_change(text,uuid,text,text),public.crm_manual_change(text,uuid,text,text),
ell_aesthetics_private.crm_manual_doctor_book(text,text,uuid,uuid,uuid,uuid),public.crm_manual_doctor_book(text,text,uuid,uuid,uuid,uuid),
ell_aesthetics_private.crm_manual_close(text,uuid,uuid,text),public.crm_manual_close(text,uuid,uuid,text),
ell_aesthetics_private.crm_manual_list(text),public.crm_manual_list(text) to authenticated;

create or replace function ell_aesthetics_private.crm_slot_action(p_action text,p_branch text,p_id uuid,p_booking uuid,p_start timestamp,p_end timestamp)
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
     where id=p_id and branch=p_branch and booking_id is null and manual_request_id is null and is_open and starts_at>now() returning id into sid;
    if not found then return false; end if;
  elsif p_action='assign' then
    -- Lock booking before the slot, matching cancellation's lock order.
    perform 1 from ell_aesthetics_private.booking_ops o join public.booking_intake b on b.id=o.booking_id and b.state='submitted'
      where o.booking_id=p_booking and b.branch=p_branch and o.status='contacted' for update of o;
    if not found then return false; end if;
    update ell_aesthetics_private.crm_slots set booking_id=p_booking
     where id=p_id and branch=p_branch and booking_id is null and manual_request_id is null and is_open and starts_at>now() returning id into sid;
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

create or replace function ell_aesthetics_private.crm_doctor_book(p_action text,p_branch text,p_doctor uuid,p_booking uuid,p_slot uuid,p_expected_slot uuid)
returns boolean language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); target ell_aesthetics_private.crm_slots%rowtype; previous ell_aesthetics_private.crm_doctor_appointments%rowtype; status text;
begin
 if not ell_aesthetics_private.crm_aal2() or p_doctor is null or p_booking is null or p_slot is null or not exists(
 select 1 from ell_aesthetics_private.crm_staff_branches s join ell_aesthetics_private.crm_doctor_branches b on b.branch=s.branch
 join ell_aesthetics_private.crm_doctors d on d.id=b.doctor_id and d.active
 where s.staff_id=actor and s.access_role='operator' and s.branch=p_branch and b.doctor_id=p_doctor
 ) then return false; end if;
 perform ell_aesthetics_private.crm_lock_doctor(p_doctor);
 select o.status into status from ell_aesthetics_private.booking_ops o join public.booking_intake b on b.id=o.booking_id and b.state='submitted'
 where o.booking_id=p_booking and b.branch=p_branch for update of o;
 if not found then return false; end if;
 if p_action='book' then
   if status<>'contacted' or p_expected_slot is not null then return false; end if;
 elsif p_action='reschedule' then
   select * into previous from ell_aesthetics_private.crm_doctor_appointments where booking_id=p_booking for update;
   if not found or status<>'confirmed' or previous.state<>'scheduled' or previous.doctor_id<>p_doctor or previous.branch<>p_branch
    or previous.slot_id is distinct from p_expected_slot or previous.starts_at<=now() or previous.slot_id=p_slot then return false; end if;
 else return false; end if;
 -- Lock all involved capacity records in consistent order before any mutation.
 perform 1 from ell_aesthetics_private.crm_slots where id in(p_slot,p_expected_slot) order by id for update;
 select * into target from ell_aesthetics_private.crm_slots where id=p_slot and branch=p_branch and is_open and booking_id is null and manual_request_id is null and starts_at>now();
 if not found then return false; end if;
 if not exists(select 1 from ell_aesthetics_private.crm_doctor_windows w where w.doctor_id=p_doctor and w.branch=p_branch and w.active
  and w.starts_at<=target.starts_at and w.ends_at>=target.ends_at) then return false; end if;
 if exists(select 1 from ell_aesthetics_private.crm_doctor_appointments a where a.doctor_id=p_doctor and a.state='scheduled'
  and a.booking_id is distinct from p_booking and a.starts_at<target.ends_at and a.ends_at>target.starts_at) then return false; end if;
 if p_action='book' then
   if not ell_aesthetics_private.crm_slot_action('assign',p_branch,p_slot,p_booking,null,null) then return false; end if;
   insert into ell_aesthetics_private.crm_doctor_appointments(booking_id,slot_id,doctor_id,branch,starts_at,ends_at,state)
    values(p_booking,p_slot,p_doctor,p_branch,target.starts_at,target.ends_at,'scheduled');
 else
   if not exists(select 1 from ell_aesthetics_private.crm_slots where id=p_expected_slot and branch=p_branch and booking_id=p_booking and is_open) then return false; end if;
   update ell_aesthetics_private.crm_slots set booking_id=null where id=p_expected_slot;
   update ell_aesthetics_private.crm_slots set booking_id=p_booking where id=p_slot;
   update ell_aesthetics_private.crm_doctor_appointments set slot_id=p_slot,starts_at=target.starts_at,ends_at=target.ends_at,updated_at=now() where booking_id=p_booking;
   update ell_aesthetics_private.crm_reminder_queue set state='superseded' where booking_id=p_booking and state='queued';
   update ell_aesthetics_private.booking_ops set updated_at=now() where booking_id=p_booking;
 end if;
 insert into ell_aesthetics_private.crm_calendar_events(branch,doctor_id,booking_id,old_slot_id,new_slot_id,operation,actor)
 values(p_branch,p_doctor,p_booking,p_expected_slot,p_slot,p_action,actor);
 return true;
end; $$;


create or replace function ell_aesthetics_private.crm_calendar(p_branch text,p_start date,p_end date) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare st timestamptz; et timestamptz; q jsonb;
begin
 if not ell_aesthetics_private.crm_aal2() or p_start is null or p_end is null or p_end<p_start or p_end-p_start>31
  or not exists(select 1 from ell_aesthetics_private.crm_staff_branches where staff_id=auth.uid() and branch=p_branch)
 then return null; end if;
 st:=p_start::timestamp at time zone 'Asia/Karachi'; et:=(p_end+1)::timestamp at time zone 'Asia/Karachi';
 select jsonb_build_object(
 'doctors',(select coalesce(jsonb_agg(jsonb_build_object('id',d.id,'name',d.name,'designation',d.designation) order by d.name),'[]'::jsonb)
  from ell_aesthetics_private.crm_doctors d join ell_aesthetics_private.crm_doctor_branches b on b.doctor_id=d.id where b.branch=p_branch and d.active),
 'windows',(select coalesce(jsonb_agg(to_jsonb(w) order by w.starts_at),'[]'::jsonb) from
  (select id,doctor_id,starts_at,ends_at from ell_aesthetics_private.crm_doctor_windows where branch=p_branch and active and starts_at<et and ends_at>st order by starts_at limit 150) w),
 'slots',(select coalesce(jsonb_agg(to_jsonb(s) order by s.starts_at),'[]'::jsonb) from
  (select id,starts_at,ends_at,booking_id,manual_request_id from ell_aesthetics_private.crm_slots where branch=p_branch and is_open and starts_at>=st and starts_at<et order by starts_at limit 150) s),
 'requests',(select coalesce(jsonb_agg(to_jsonb(b) order by b.created_at desc),'[]'::jsonb) from
  (select o.booking_id,b.created_at from ell_aesthetics_private.booking_ops o join public.booking_intake b on b.id=o.booking_id and b.state='submitted'
   where b.branch=p_branch and o.status='contacted' order by b.created_at desc limit 100)b),
 'manual_requests',(select coalesce(jsonb_agg(to_jsonb(r) order by r.created_at desc),'[]'::jsonb) from
 (select id, client_id, created_at from ell_aesthetics_private.crm_manual_requests where branch=p_branch and status='contacted' order by created_at desc limit 100)r),
 'appointments',(select coalesce(jsonb_agg(to_jsonb(a) order by a.starts_at),'[]'::jsonb) from
  (select booking_id,manual_request_id,slot_id,doctor_id,starts_at,ends_at,state from ell_aesthetics_private.crm_doctor_appointments where branch=p_branch and starts_at>=st and starts_at<et order by starts_at limit 150)a),
 'reminders_enabled',coalesce((select enabled from ell_aesthetics_private.crm_reminder_settings where branch=p_branch),false)
 ) into q;
 return q;
end; $$;

create or replace function ell_aesthetics_private.crm_list() returns jsonb
language sql stable security definer set search_path='' as $$
  select case when count(*)=0 then null else jsonb_build_object(
    'branches', jsonb_agg(jsonb_build_object('branch',s.branch,'role',s.access_role) order by s.branch),
    'slots',(select coalesce(jsonb_agg(to_jsonb(z) order by z.starts_at),'[]'::jsonb)
      from (select sl.id,sl.branch,sl.starts_at,sl.ends_at,sl.booking_id,sl.manual_request_id
        from ell_aesthetics_private.crm_slots sl
        join ell_aesthetics_private.crm_staff_branches sx on sx.branch=sl.branch and sx.staff_id=(select auth.uid())
        where sl.is_open and sl.ends_at>now() order by sl.starts_at limit 150) z),
    'bookings',(select coalesce(jsonb_agg(to_jsonb(q) order by q.created_at desc,q.reference),'[]'::jsonb)
      from (select b.id as reference,b.branch,c.name,c.email,c.phone,b.created_at,o.status
        from public.booking_intake b join ell_aesthetics_private.booking_ops o on o.booking_id=b.id
        join ell_aesthetics_private.crm_clients c on c.source_booking_id=b.id join ell_aesthetics_private.crm_staff_branches x on x.branch=b.branch and x.staff_id=(select auth.uid())
        where b.state='submitted' order by b.created_at desc,b.id limit 100) q)) end
  from ell_aesthetics_private.crm_staff_branches s where s.staff_id=(select auth.uid()) and (select ell_aesthetics_private.crm_aal2());
$$;



create function ell_aesthetics_private.crm_queue_manual_reminder(p_branch text,p_request uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); a ell_aesthetics_private.crm_doctor_appointments%rowtype; minutes integer;
begin
 if not ell_aesthetics_private.crm_aal2() or not exists(select 1 from ell_aesthetics_private.crm_staff_branches
 where staff_id=actor and branch=p_branch and access_role='operator') then return false; end if;
 select lead_minutes into minutes from ell_aesthetics_private.crm_reminder_settings where branch=p_branch and enabled;
 if not found then return false; end if;
 select * into a from ell_aesthetics_private.crm_doctor_appointments where manual_request_id=p_request and branch=p_branch and state='scheduled' and starts_at>now() for update;
 if not found then return false; end if;
 insert into ell_aesthetics_private.crm_reminder_queue(manual_request_id,branch,appointment_start,scheduled_for,state)
 values(p_request,p_branch,a.starts_at,greatest(now(),a.starts_at-make_interval(mins=>minutes)),'queued')
 on conflict(manual_request_id,appointment_start) do update set state='queued',scheduled_for=excluded.scheduled_for where crm_reminder_queue.state='superseded';
 if found then insert into ell_aesthetics_private.crm_calendar_events(branch,doctor_id,manual_request_id,operation,actor)
 values(p_branch,a.doctor_id,p_request,'queue_reminder',actor); end if;
 return true;
end; $$;
create function public.crm_queue_manual_reminder(p_branch text,p_request uuid) returns boolean language sql security invoker set search_path='' as $$
 select ell_aesthetics_private.crm_queue_manual_reminder(p_branch,p_request) $$;
revoke all on function ell_aesthetics_private.crm_queue_manual_reminder(text,uuid),public.crm_queue_manual_reminder(text,uuid) from public,anon,authenticated,service_role,ellas_booking_mail;
grant execute on function ell_aesthetics_private.crm_queue_manual_reminder(text,uuid),public.crm_queue_manual_reminder(text,uuid) to authenticated;
