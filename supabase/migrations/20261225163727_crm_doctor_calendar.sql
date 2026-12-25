-- Phase 3. Verified clinician windows and doctor-aware appointment scheduling.
-- Existing branch capacity remains authoritative; no doctors or schedules seeded.
alter table ell_aesthetics_private.crm_slots add constraint crm_slot_id_branch_unique unique(id,branch);
create table ell_aesthetics_private.crm_doctor_windows (
 id uuid primary key default gen_random_uuid(),
 doctor_id uuid not null,
 branch text not null,
 starts_at timestamptz not null,
 ends_at timestamptz not null check(ends_at>starts_at),
 active boolean not null default true,
 foreign key(doctor_id,branch) references ell_aesthetics_private.crm_doctor_branches(doctor_id,branch)
);
create index crm_doctor_window_time on ell_aesthetics_private.crm_doctor_windows(doctor_id,starts_at) where active;
create table ell_aesthetics_private.crm_doctor_appointments (
 booking_id uuid primary key references ell_aesthetics_private.booking_ops(booking_id),
 slot_id uuid not null,
 doctor_id uuid not null,
 branch text not null,
 starts_at timestamptz not null,
 ends_at timestamptz not null check(ends_at>starts_at),
 state text not null check(state in('scheduled','cancelled','closed')),
 updated_at timestamptz not null default now(),
 foreign key(slot_id,branch) references ell_aesthetics_private.crm_slots(id,branch),
 foreign key(doctor_id,branch) references ell_aesthetics_private.crm_doctor_branches(doctor_id,branch)
);
create unique index crm_doctor_appointment_active_slot on ell_aesthetics_private.crm_doctor_appointments(slot_id) where state='scheduled';
create index crm_doctor_appointment_time on ell_aesthetics_private.crm_doctor_appointments(doctor_id,starts_at) where state='scheduled';
-- Database-level non-overlap constraints remain effective at higher isolation levels
-- and guard against accidental privileged inserts. Locate existing extension schema safely.
create schema if not exists extensions;
create extension if not exists btree_gist with schema extensions;
do $calendar_constraints$
declare ext_schema text;
begin
 select n.nspname into ext_schema from pg_extension e join pg_namespace n on n.oid=e.extnamespace where e.extname='btree_gist';
 execute format('alter table ell_aesthetics_private.crm_doctor_windows add constraint crm_doctor_window_no_overlap exclude using gist (doctor_id %I.gist_uuid_ops with =, tstzrange(starts_at,ends_at,''[)'') with &&) where (active)',ext_schema);
 execute format('alter table ell_aesthetics_private.crm_doctor_appointments add constraint crm_doctor_appointment_no_overlap exclude using gist (doctor_id %I.gist_uuid_ops with =, tstzrange(starts_at,ends_at,''[)'') with &&) where (state=''scheduled'')',ext_schema);
 execute format('alter table ell_aesthetics_private.crm_slots add constraint crm_branch_slot_no_overlap exclude using gist (branch %I.gist_text_ops with =, tstzrange(starts_at,ends_at,''[)'') with &&) where (is_open)',ext_schema);
end; $calendar_constraints$;
create table ell_aesthetics_private.crm_calendar_events (
 id bigint generated always as identity primary key,
 branch text not null,
 doctor_id uuid not null,
 booking_id uuid references ell_aesthetics_private.booking_ops(booking_id),
 window_id uuid references ell_aesthetics_private.crm_doctor_windows(id),
 old_slot_id uuid references ell_aesthetics_private.crm_slots(id),
 new_slot_id uuid references ell_aesthetics_private.crm_slots(id),
 operation text not null check(operation in('open_window','withdraw_window','book','reschedule','cancel','close','queue_reminder')),
 actor uuid not null,
 created_at timestamptz not null default now()
);
create table ell_aesthetics_private.crm_reminder_settings (
 branch text primary key check(branch in('Multan','Karachi','Bahawalpur')),
 enabled boolean not null default false,
 lead_minutes integer not null default 1440 check(lead_minutes between 5 and 10080)
);
create table ell_aesthetics_private.crm_reminder_queue (
 id uuid primary key default gen_random_uuid(),
 booking_id uuid not null references ell_aesthetics_private.crm_doctor_appointments(booking_id),
 branch text not null,
 appointment_start timestamptz not null,
 scheduled_for timestamptz not null,
 state text not null check(state in('queued','superseded')),
 created_at timestamptz not null default now(),
 unique(booking_id,appointment_start)
);
alter table ell_aesthetics_private.crm_doctor_windows enable row level security;
alter table ell_aesthetics_private.crm_doctor_appointments enable row level security;
alter table ell_aesthetics_private.crm_calendar_events enable row level security;
alter table ell_aesthetics_private.crm_reminder_settings enable row level security;
alter table ell_aesthetics_private.crm_reminder_queue enable row level security;
revoke all on ell_aesthetics_private.crm_doctor_windows,ell_aesthetics_private.crm_doctor_appointments,
ell_aesthetics_private.crm_calendar_events,ell_aesthetics_private.crm_reminder_settings,ell_aesthetics_private.crm_reminder_queue
from public,anon,authenticated,service_role,ellas_booking_mail;

-- Shared transaction lock serializes all approved doctor mutations, even across branches.
create function ell_aesthetics_private.crm_lock_doctor(p_doctor uuid) returns void
language sql volatile security invoker set search_path='' as $$
 select pg_advisory_xact_lock(hashtextextended(p_doctor::text,94287327))
$$;
revoke all on function ell_aesthetics_private.crm_lock_doctor(uuid) from public,anon,authenticated,service_role,ellas_booking_mail;

create function ell_aesthetics_private.crm_doctor_window(p_action text,p_branch text,p_doctor uuid,p_window uuid,p_start timestamp,p_end timestamp)
returns boolean language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); st timestamptz; et timestamptz; wid uuid;
begin
 if not ell_aesthetics_private.crm_aal2() or p_doctor is null or not exists(
 select 1 from ell_aesthetics_private.crm_staff_branches s join ell_aesthetics_private.crm_doctor_branches b on b.branch=s.branch
 join ell_aesthetics_private.crm_doctors d on d.id=b.doctor_id and d.active
 where s.staff_id=actor and s.access_role='operator' and s.branch=p_branch and b.doctor_id=p_doctor
 ) then return false; end if;
 perform ell_aesthetics_private.crm_lock_doctor(p_doctor);
 if p_action='open_window' then
   st:=p_start at time zone 'Asia/Karachi'; et:=p_end at time zone 'Asia/Karachi';
   if st is null or et is null or st<=now() or st>now()+interval '90 days' or et-st not between interval '5 minutes' and interval '12 hours' then return false; end if;
   if exists(select 1 from ell_aesthetics_private.crm_doctor_windows where doctor_id=p_doctor and active and starts_at<et and ends_at>st) then return false; end if;
   insert into ell_aesthetics_private.crm_doctor_windows(doctor_id,branch,starts_at,ends_at) values(p_doctor,p_branch,st,et) returning id into wid;
 elsif p_action='withdraw_window' then
   if exists(select 1 from ell_aesthetics_private.crm_doctor_windows w join ell_aesthetics_private.crm_doctor_appointments a on a.doctor_id=w.doctor_id
     and a.branch=w.branch and a.state='scheduled' and a.starts_at<w.ends_at and a.ends_at>w.starts_at where w.id=p_window) then return false; end if;
   update ell_aesthetics_private.crm_doctor_windows set active=false where id=p_window and branch=p_branch and doctor_id=p_doctor and active and starts_at>now() returning id into wid;
   if not found then return false; end if;
 else return false; end if;
 insert into ell_aesthetics_private.crm_calendar_events(branch,doctor_id,window_id,operation,actor) values(p_branch,p_doctor,wid,p_action,actor);
 return true;
end; $$;

create function ell_aesthetics_private.crm_doctor_book(p_action text,p_branch text,p_doctor uuid,p_booking uuid,p_slot uuid,p_expected_slot uuid)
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
 select * into target from ell_aesthetics_private.crm_slots where id=p_slot and branch=p_branch and is_open and booking_id is null and starts_at>now();
 if not found then return false; end if;
 if not exists(select 1 from ell_aesthetics_private.crm_doctor_windows w where w.doctor_id=p_doctor and w.branch=p_branch and w.active
  and w.starts_at<=target.starts_at and w.ends_at>=target.ends_at) then return false; end if;
 if exists(select 1 from ell_aesthetics_private.crm_doctor_appointments a where a.doctor_id=p_doctor and a.state='scheduled'
  and a.booking_id<>p_booking and a.starts_at<target.ends_at and a.ends_at>target.starts_at) then return false; end if;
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

-- Existing booking cancellation/closure drives the doctor's matching appointment state.
create function ell_aesthetics_private.crm_doctor_booking_transition() returns trigger
language plpgsql security definer set search_path='' as $$
declare a ell_aesthetics_private.crm_doctor_appointments%rowtype;
begin
 if new.status in('cancelled','closed') and old.status is distinct from new.status then
  update ell_aesthetics_private.crm_doctor_appointments set state=new.status,updated_at=now()
   where booking_id=new.booking_id and state='scheduled' returning * into a;
  if found then
   update ell_aesthetics_private.crm_reminder_queue set state='superseded' where booking_id=new.booking_id and state='queued';
   insert into ell_aesthetics_private.crm_calendar_events(branch,doctor_id,booking_id,old_slot_id,operation,actor)
    values(a.branch,a.doctor_id,a.booking_id,a.slot_id,case new.status when 'cancelled' then 'cancel' else 'close' end,auth.uid());
  end if;
 end if;
 return new;
end; $$;
revoke all on function ell_aesthetics_private.crm_doctor_booking_transition() from public,anon,authenticated,service_role,ellas_booking_mail;
create trigger crm_doctor_booking_transition after update of status on ell_aesthetics_private.booking_ops
for each row execute function ell_aesthetics_private.crm_doctor_booking_transition();

-- Explicit reminder planning only, reference-only. No worker or external communication.
create function ell_aesthetics_private.crm_queue_reminder(p_branch text,p_booking uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); a ell_aesthetics_private.crm_doctor_appointments%rowtype; minutes integer;
begin
 if not ell_aesthetics_private.crm_aal2() or not exists(select 1 from ell_aesthetics_private.crm_staff_branches
  where staff_id=actor and branch=p_branch and access_role='operator') then return false; end if;
 select lead_minutes into minutes from ell_aesthetics_private.crm_reminder_settings where branch=p_branch and enabled;
 if not found then return false; end if;
 select * into a from ell_aesthetics_private.crm_doctor_appointments where booking_id=p_booking and branch=p_branch and state='scheduled' and starts_at>now() for update;
 if not found then return false; end if;
 insert into ell_aesthetics_private.crm_reminder_queue(booking_id,branch,appointment_start,scheduled_for,state)
 values(p_booking,p_branch,a.starts_at,greatest(now(),a.starts_at-make_interval(mins=>minutes)),'queued')
 on conflict(booking_id,appointment_start) do update set state='queued',scheduled_for=excluded.scheduled_for where crm_reminder_queue.state='superseded';
 if found then insert into ell_aesthetics_private.crm_calendar_events(branch,doctor_id,booking_id,operation,actor)
 values(p_branch,a.doctor_id,p_booking,'queue_reminder',actor); end if;
 return true;
end; $$;

create function ell_aesthetics_private.crm_calendar(p_branch text,p_start date,p_end date) returns jsonb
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
  (select id,starts_at,ends_at,booking_id from ell_aesthetics_private.crm_slots where branch=p_branch and is_open and starts_at>=st and starts_at<et order by starts_at limit 150) s),
 'requests',(select coalesce(jsonb_agg(to_jsonb(b) order by b.created_at desc),'[]'::jsonb) from
  (select o.booking_id,b.created_at from ell_aesthetics_private.booking_ops o join public.booking_intake b on b.id=o.booking_id and b.state='submitted'
   where b.branch=p_branch and o.status='contacted' order by b.created_at desc limit 100)b),
 'appointments',(select coalesce(jsonb_agg(to_jsonb(a) order by a.starts_at),'[]'::jsonb) from
  (select booking_id,slot_id,doctor_id,starts_at,ends_at,state from ell_aesthetics_private.crm_doctor_appointments where branch=p_branch and starts_at>=st and starts_at<et order by starts_at limit 150)a),
 'reminders_enabled',coalesce((select enabled from ell_aesthetics_private.crm_reminder_settings where branch=p_branch),false)
 ) into q;
 return q;
end; $$;
create function public.crm_doctor_window(p_action text,p_branch text,p_doctor uuid,p_window uuid,p_start timestamp,p_end timestamp)
returns boolean language sql security invoker set search_path='' as $$select ell_aesthetics_private.crm_doctor_window(p_action,p_branch,p_doctor,p_window,p_start,p_end)$$;
create function public.crm_doctor_book(p_action text,p_branch text,p_doctor uuid,p_booking uuid,p_slot uuid,p_expected_slot uuid)
returns boolean language sql security invoker set search_path='' as $$select ell_aesthetics_private.crm_doctor_book(p_action,p_branch,p_doctor,p_booking,p_slot,p_expected_slot)$$;
create function public.crm_queue_reminder(p_branch text,p_booking uuid)
returns boolean language sql security invoker set search_path='' as $$select ell_aesthetics_private.crm_queue_reminder(p_branch,p_booking)$$;
create function public.crm_calendar(p_branch text,p_start date,p_end date)
returns jsonb language sql stable security invoker set search_path='' as $$select ell_aesthetics_private.crm_calendar(p_branch,p_start,p_end)$$;
revoke all on function ell_aesthetics_private.crm_doctor_window(text,text,uuid,uuid,timestamp,timestamp),public.crm_doctor_window(text,text,uuid,uuid,timestamp,timestamp),
ell_aesthetics_private.crm_doctor_book(text,text,uuid,uuid,uuid,uuid),public.crm_doctor_book(text,text,uuid,uuid,uuid,uuid),
ell_aesthetics_private.crm_queue_reminder(text,uuid),public.crm_queue_reminder(text,uuid),
ell_aesthetics_private.crm_calendar(text,date,date),public.crm_calendar(text,date,date)
from public,anon,authenticated,service_role,ellas_booking_mail;
grant execute on function ell_aesthetics_private.crm_doctor_window(text,text,uuid,uuid,timestamp,timestamp),public.crm_doctor_window(text,text,uuid,uuid,timestamp,timestamp),
ell_aesthetics_private.crm_doctor_book(text,text,uuid,uuid,uuid,uuid),public.crm_doctor_book(text,text,uuid,uuid,uuid,uuid),
ell_aesthetics_private.crm_queue_reminder(text,uuid),public.crm_queue_reminder(text,uuid),
ell_aesthetics_private.crm_calendar(text,date,date),public.crm_calendar(text,date,date)
to authenticated;

create function ell_aesthetics_private.crm_doctor_close(p_branch text,p_booking uuid,p_expected_slot uuid,p_next text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not ell_aesthetics_private.crm_aal2() or p_next is null or p_next not in('cancelled','closed') or not exists(
 select 1 from ell_aesthetics_private.crm_staff_branches where staff_id=auth.uid() and branch=p_branch and access_role='operator'
 ) then return false; end if;
 perform 1 from ell_aesthetics_private.booking_ops where booking_id=p_booking and status='confirmed' for update;
 if not found or not exists(select 1 from ell_aesthetics_private.crm_doctor_appointments
 where booking_id=p_booking and branch=p_branch and slot_id=p_expected_slot and state='scheduled') then return false; end if;
 return ell_aesthetics_private.crm_transition(p_booking,'confirmed',p_next);
end; $$;
create function public.crm_doctor_close(p_branch text,p_booking uuid,p_expected_slot uuid,p_next text)
returns boolean language sql security invoker set search_path='' as $$select ell_aesthetics_private.crm_doctor_close(p_branch,p_booking,p_expected_slot,p_next)$$;
revoke all on function ell_aesthetics_private.crm_doctor_close(text,uuid,uuid,text),public.crm_doctor_close(text,uuid,uuid,text) from public,anon,authenticated,service_role,ellas_booking_mail;
grant execute on function ell_aesthetics_private.crm_doctor_close(text,uuid,uuid,text),public.crm_doctor_close(text,uuid,uuid,text) to authenticated;
