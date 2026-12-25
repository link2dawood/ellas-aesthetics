-- Admin identity is separate from branch access. Only trusted provisioning grants roles.
create table ell_aesthetics_private.crm_admins (
  staff_id uuid primary key,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
insert into ell_aesthetics_private.crm_admins(staff_id)
  select distinct staff_id from ell_aesthetics_private.crm_staff_branches;
alter table ell_aesthetics_private.crm_staff_branches add foreign key(staff_id)
  references ell_aesthetics_private.crm_admins(staff_id);
-- Never merge identities automatically: one client record for each explicitly submitted booking.
create table ell_aesthetics_private.crm_clients (
  id uuid primary key default gen_random_uuid(),
  source_booking_id uuid unique references ell_aesthetics_private.booking_ops(booking_id),
  branch text not null check (branch in ('Multan','Karachi','Bahawalpur')),
  name text not null check (char_length(name) between 1 and 100),
  email text check (char_length(email)<=254 and email ~ '^[^[:space:]@]+@[^[:space:]@.]+([.][^[:space:]@.]+)+$'),
  phone text check (phone ~ '^\+?[0-9]{10,15}$'),
  created_at timestamptz not null default now(),
  consent_version text not null,
  check(email is not null or phone is not null)
);
create index crm_clients_branch_created on ell_aesthetics_private.crm_clients(branch,created_at desc);
create table ell_aesthetics_private.crm_client_events (
  id bigint generated always as identity primary key,
  client_id uuid not null references ell_aesthetics_private.crm_clients(id),
  staff_id uuid not null,
  operation text not null check(operation in ('create','edit')),
  created_at timestamptz not null default now()
);
create table ell_aesthetics_private.crm_services (
  slug text primary key,
  name text not null,
  category text not null
);
insert into ell_aesthetics_private.crm_services values
('laser','Laser Hair Removal','Laser'),('carbon','Carbon Laser','Laser'),('hydrafacial','HydraFacial','Skin'),
('peels','Chemical Peels','Skin'),('prp','PRP & Regeneration','Skin'),('fillers','Fillers, Botox & Threads','Injectables'),
('drips','Drips','Wellness'),('fat','Fat Dissolving','Wellness'),('other','Other Treatments','Injectables');
alter table ell_aesthetics_private.crm_admins enable row level security;
alter table ell_aesthetics_private.crm_clients enable row level security;
alter table ell_aesthetics_private.crm_client_events enable row level security;
alter table ell_aesthetics_private.crm_services enable row level security;
revoke all on ell_aesthetics_private.crm_admins,ell_aesthetics_private.crm_clients,ell_aesthetics_private.crm_client_events,ell_aesthetics_private.crm_services
  from public,anon,authenticated,service_role,ellas_booking_mail;

create function ell_aesthetics_private.crm_queue_client() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  insert into ell_aesthetics_private.crm_clients(source_booking_id,branch,name,email,phone,consent_version)
  select id,branch,name,email,phone,consent_version from public.booking_intake where id=new.booking_id and state='submitted'
  on conflict(source_booking_id) do nothing;
  return new;
end; $$;
revoke all on function ell_aesthetics_private.crm_queue_client() from public,anon,authenticated,service_role,ellas_booking_mail;
create trigger crm_queue_client after insert on ell_aesthetics_private.booking_ops
for each row execute function ell_aesthetics_private.crm_queue_client();
insert into ell_aesthetics_private.crm_clients(source_booking_id,branch,name,email,phone,consent_version)
select b.id,b.branch,b.name,b.email,b.phone,b.consent_version from public.booking_intake b
join ell_aesthetics_private.booking_ops o on o.booking_id=b.id where b.state='submitted'
on conflict(source_booking_id) do nothing;

create or replace function ell_aesthetics_private.crm_aal2() returns boolean
language sql stable security invoker set search_path='' as $$
  select coalesce(auth.jwt()->>'aal' = 'aal2',false) and exists (
    select 1 from auth.sessions ss join ell_aesthetics_private.crm_admins a on a.staff_id=ss.user_id and a.active
    where ss.user_id=auth.uid() and ss.id::text=auth.jwt()->>'session_id'
    and (ss.not_after is null or ss.not_after > statement_timestamp())
  )
$$;

create function ell_aesthetics_private.crm_client_action(p_branch text,p_id uuid,p_name text,p_email text,p_phone text,p_consent boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); cid uuid; op text;
begin
 if not ell_aesthetics_private.crm_aal2() or p_consent is distinct from true or not exists(
   select 1 from ell_aesthetics_private.crm_staff_branches where staff_id=actor and branch=p_branch and access_role='operator'
 ) then return false; end if;
 if p_id is null then
   insert into ell_aesthetics_private.crm_clients(branch,name,email,phone,consent_version)
    values(p_branch,btrim(p_name),nullif(btrim(p_email),''),nullif(btrim(p_phone),''),'staff-confirmed-v1') returning id into cid;
   op:='create';
 else
   update ell_aesthetics_private.crm_clients set name=btrim(p_name),email=nullif(btrim(p_email),''),phone=nullif(btrim(p_phone),'')
    where id=p_id and branch=p_branch returning id into cid;
   if not found then return false; end if;
   op:='edit';
 end if;
 insert into ell_aesthetics_private.crm_client_events(client_id,staff_id,operation) values(cid,actor,op);
 return true;
exception when check_violation or not_null_violation then return false;
end; $$;

create function ell_aesthetics_private.crm_dashboard(p_branch text,p_start date,p_end date) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare st timestamptz; et timestamptz; q jsonb;
begin
 if not ell_aesthetics_private.crm_aal2() or p_start is null or p_end is null or p_end<p_start or p_end-p_start>92
   or not exists(select 1 from ell_aesthetics_private.crm_staff_branches where staff_id=auth.uid() and branch=p_branch)
 then return null; end if;
 st:=p_start::timestamp at time zone 'Asia/Karachi'; et:=(p_end+1)::timestamp at time zone 'Asia/Karachi';
 select jsonb_build_object(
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
create function public.crm_client_action(p_branch text,p_id uuid,p_name text,p_email text,p_phone text,p_consent boolean)
returns boolean language sql security invoker set search_path='' as $$
 select ell_aesthetics_private.crm_client_action(p_branch,p_id,p_name,p_email,p_phone,p_consent)
$$;
create function public.crm_dashboard(p_branch text,p_start date,p_end date)
returns jsonb language sql stable security invoker set search_path='' as $$
 select ell_aesthetics_private.crm_dashboard(p_branch,p_start,p_end)
$$;
revoke all on function ell_aesthetics_private.crm_client_action(text,uuid,text,text,text,boolean),public.crm_client_action(text,uuid,text,text,text,boolean),
ell_aesthetics_private.crm_dashboard(text,date,date),public.crm_dashboard(text,date,date) from public,anon,authenticated,service_role,ellas_booking_mail;
grant execute on function ell_aesthetics_private.crm_client_action(text,uuid,text,text,text,boolean),public.crm_client_action(text,uuid,text,text,text,boolean),
ell_aesthetics_private.crm_dashboard(text,date,date),public.crm_dashboard(text,date,date) to authenticated;

create or replace function ell_aesthetics_private.crm_list() returns jsonb
language sql stable security definer set search_path='' as $$
  select case when count(*)=0 then null else jsonb_build_object(
    'branches', jsonb_agg(jsonb_build_object('branch',s.branch,'role',s.access_role) order by s.branch),
    'slots',(select coalesce(jsonb_agg(to_jsonb(z) order by z.starts_at),'[]'::jsonb)
      from (select sl.id,sl.branch,sl.starts_at,sl.ends_at,sl.booking_id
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


-- Integrated CMS roles remain independent; global staff deactivation applies to every module.
create or replace function ell_aesthetics_private.cms_aal2() returns boolean
language sql stable security invoker set search_path='' as $$
 select ell_aesthetics_private.crm_aal2()
$$;
