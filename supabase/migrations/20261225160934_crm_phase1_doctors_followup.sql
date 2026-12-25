create table ell_aesthetics_private.crm_service_categories(name text primary key);
insert into ell_aesthetics_private.crm_service_categories select distinct category from ell_aesthetics_private.crm_services;
alter table ell_aesthetics_private.crm_services add foreign key(category) references ell_aesthetics_private.crm_service_categories(name);
create table ell_aesthetics_private.crm_doctors (
  id uuid primary key default gen_random_uuid(),
  name text not null check(char_length(name) between 1 and 100),
  designation text not null check(char_length(designation) between 1 and 100),
  registration_authority text,
  registration_number text,
  verified_at timestamptz not null,
  active boolean not null default true
);
create table ell_aesthetics_private.crm_doctor_branches (
  doctor_id uuid not null references ell_aesthetics_private.crm_doctors(id),
  branch text not null check(branch in ('Multan','Karachi','Bahawalpur')),
  primary key(doctor_id,branch)
);
-- No doctor seeds: the existing approved website roster is empty.
create table ell_aesthetics_private.crm_followups (
  booking_id uuid primary key references ell_aesthetics_private.booking_ops(booking_id),
  status text not null check(status in ('planned','completed','cancelled')),
  due_date date not null,
  updated_at timestamptz not null default now()
);
create table ell_aesthetics_private.crm_followup_events (
  id bigint generated always as identity primary key,
  booking_id uuid not null references ell_aesthetics_private.booking_ops(booking_id),
  actor uuid not null,
  previous_status text,
  next_status text not null,
  created_at timestamptz not null default now()
);
alter table ell_aesthetics_private.crm_service_categories enable row level security;
alter table ell_aesthetics_private.crm_doctors enable row level security;
alter table ell_aesthetics_private.crm_doctor_branches enable row level security;
alter table ell_aesthetics_private.crm_followups enable row level security;
alter table ell_aesthetics_private.crm_followup_events enable row level security;
revoke all on ell_aesthetics_private.crm_service_categories,ell_aesthetics_private.crm_doctors,ell_aesthetics_private.crm_doctor_branches,ell_aesthetics_private.crm_followups,ell_aesthetics_private.crm_followup_events
from public,anon,authenticated,service_role,ellas_booking_mail;

create function ell_aesthetics_private.crm_followup(p_id uuid,p_expected text,p_next text,p_due date)
returns boolean language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); old text; today date:=(now() at time zone 'Asia/Karachi')::date;
begin
 if not ell_aesthetics_private.crm_aal2() then return false; end if;
 -- Lock booking to serialize even the first planned follow-up. No communication is triggered.
 perform 1 from ell_aesthetics_private.booking_ops o join public.booking_intake b on b.id=o.booking_id and b.state='submitted'
 join ell_aesthetics_private.crm_staff_branches s on s.staff_id=actor and s.branch=b.branch and s.access_role='operator'
 where o.booking_id=p_id and o.status in ('contacted','confirmed','closed') for update of o;
 if not found then return false; end if;
 select status into old from ell_aesthetics_private.crm_followups where booking_id=p_id;
 if old is distinct from p_expected then return false; end if;
 if p_next='planned' and (old is null or old in ('completed','cancelled')) then
   if p_due is null or p_due<today or p_due>today+90 then return false; end if;
   insert into ell_aesthetics_private.crm_followups(booking_id,status,due_date) values(p_id,p_next,p_due)
   on conflict(booking_id) do update set status=excluded.status,due_date=excluded.due_date,updated_at=now();
 elsif old='planned' and p_next in ('completed','cancelled') then
   update ell_aesthetics_private.crm_followups set status=p_next,updated_at=now() where booking_id=p_id;
 else return false; end if;
 insert into ell_aesthetics_private.crm_followup_events(booking_id,actor,previous_status,next_status) values(p_id,actor,old,p_next);
 return true;
end; $$;
create function public.crm_followup(p_id uuid,p_expected text,p_next text,p_due date)
returns boolean language sql security invoker set search_path='' as $$
 select ell_aesthetics_private.crm_followup(p_id,p_expected,p_next,p_due)
$$;
revoke all on function ell_aesthetics_private.crm_followup(uuid,text,text,date),public.crm_followup(uuid,text,text,date) from public,anon,authenticated,service_role,ellas_booking_mail;
grant execute on function ell_aesthetics_private.crm_followup(uuid,text,text,date),public.crm_followup(uuid,text,text,date) to authenticated;

create or replace function ell_aesthetics_private.crm_dashboard(p_branch text,p_start date,p_end date) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare st timestamptz; et timestamptz; q jsonb;
begin
 if not ell_aesthetics_private.crm_aal2() or p_start is null or p_end is null or p_end<p_start or p_end-p_start>92
   or not exists(select 1 from ell_aesthetics_private.crm_staff_branches where staff_id=auth.uid() and branch=p_branch)
 then return null; end if;
 st:=p_start::timestamp at time zone 'Asia/Karachi'; et:=(p_end+1)::timestamp at time zone 'Asia/Karachi';
 select jsonb_build_object(
   'doctors',(select coalesce(jsonb_agg(to_jsonb(d) order by d.name),'[]'::jsonb) from
      (select d.id,d.name,d.designation,d.registration_authority,d.registration_number
       from ell_aesthetics_private.crm_doctors d join ell_aesthetics_private.crm_doctor_branches db on db.doctor_id=d.id
       where db.branch=p_branch and d.active) d),
   'followups',(select coalesce(jsonb_agg(to_jsonb(f) order by f.due_date),'[]'::jsonb) from
      (select f.booking_id,f.status,f.due_date from ell_aesthetics_private.crm_followups f
       join public.booking_intake b on b.id=f.booking_id and b.state='submitted' where b.branch=p_branch
       order by due_date limit 100) f),
   'clients',(select coalesce(jsonb_agg(to_jsonb(c)),'[]'::jsonb) from (select id,source_booking_id,name,email,phone,branch from ell_aesthetics_private.crm_clients where branch=p_branch order by created_at desc,id limit 100)c),
   'services',(select coalesce(jsonb_agg(to_jsonb(s) order by s.slug),'[]'::jsonb) from ell_aesthetics_private.crm_services s),
   'staff',(select coalesce(jsonb_agg(jsonb_build_object('role',access_role,'count',n)),'[]'::jsonb) from
      (select access_role,count(*) n from ell_aesthetics_private.crm_staff_branches b join ell_aesthetics_private.crm_admins a on a.staff_id=b.staff_id and a.active where branch=p_branch group by access_role) z),
   'kpis',(select jsonb_build_object('requests',count(*),'new',count(*) filter(where status='new'),
      'confirmed',count(*) filter(where status='confirmed'),'cancelled',count(*) filter(where status='cancelled'))
      from ell_aesthetics_private.booking_ops o join public.booking_intake b on b.id=o.booking_id and b.state='submitted'
      where b.branch=p_branch and b.created_at>=st and b.created_at<et),
   'slots',(select jsonb_build_object('capacity',count(*),'booked',count(*) filter(where booking_id is not null))
     from ell_aesthetics_private.crm_slots where branch=p_branch and is_open and starts_at>=st and starts_at<et)
 ) into q;
 return q;
end; $$;
