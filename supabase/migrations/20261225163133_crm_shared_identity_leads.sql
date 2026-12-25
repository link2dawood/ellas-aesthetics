-- Separate phase two: explicit patient identity linkage and branch lead lifecycle.
-- Opaque shared identities carry no global contact details or cross-branch access grants.
create table ell_aesthetics_private.crm_patients (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now()
);
alter table ell_aesthetics_private.crm_clients add constraint crm_client_id_branch_unique unique(id,branch);
create table ell_aesthetics_private.crm_patient_links (
  client_id uuid primary key,
  patient_id uuid not null references ell_aesthetics_private.crm_patients(id),
  branch text not null,
  consent_version text not null check(consent_version='identity-link-v1'),
  linked_at timestamptz not null default now(),
  foreign key(client_id,branch) references ell_aesthetics_private.crm_clients(id,branch),
  unique(patient_id,branch)
);
create table ell_aesthetics_private.crm_identity_coordinators (
  staff_id uuid not null references ell_aesthetics_private.crm_admins(staff_id),
  branch text not null check(branch in ('Multan','Karachi','Bahawalpur')),
  primary key(staff_id,branch)
);
create table ell_aesthetics_private.crm_identity_events (
  id bigint generated always as identity primary key,
  patient_id uuid not null references ell_aesthetics_private.crm_patients(id),
  first_client uuid not null references ell_aesthetics_private.crm_clients(id),
  second_client uuid not null references ell_aesthetics_private.crm_clients(id),
  actor uuid not null,
  action text not null check(action='link'),
  created_at timestamptz not null default now(),
  check(first_client<>second_client)
);
create table ell_aesthetics_private.crm_leads (
  id uuid primary key default gen_random_uuid(),
  branch text not null check(branch in ('Multan','Karachi','Bahawalpur')),
  name text not null check(char_length(name) between 1 and 100),
  email text check(char_length(email)<=254 and email ~ '^[^[:space:]@]+@[^[:space:]@.]+([.][^[:space:]@.]+)+$'),
  phone text check(phone ~ '^\+?[0-9]{10,15}$'),
  stage text not null default 'new' check(stage in ('new','contacted','consultation_planned','consultation_completed','converted','closed')),
  consent_version text not null check(consent_version='lead-staff-confirmed-v1'),
  created_at timestamptz not null default now(),
  converted_client_id uuid unique,
  foreign key(converted_client_id,branch) references ell_aesthetics_private.crm_clients(id,branch),
  check(email is not null or phone is not null),
  check((stage='converted')=(converted_client_id is not null))
);
create index crm_leads_branch_created on ell_aesthetics_private.crm_leads(branch,created_at desc);
create table ell_aesthetics_private.crm_lead_events (
  id bigint generated always as identity primary key,
  lead_id uuid not null references ell_aesthetics_private.crm_leads(id),
  actor uuid not null,
  previous_stage text,
  next_stage text not null,
  created_at timestamptz not null default now()
);
alter table ell_aesthetics_private.crm_patients enable row level security;
alter table ell_aesthetics_private.crm_patient_links enable row level security;
alter table ell_aesthetics_private.crm_identity_coordinators enable row level security;
alter table ell_aesthetics_private.crm_identity_events enable row level security;
alter table ell_aesthetics_private.crm_leads enable row level security;
alter table ell_aesthetics_private.crm_lead_events enable row level security;
revoke all on ell_aesthetics_private.crm_patients,ell_aesthetics_private.crm_patient_links,
ell_aesthetics_private.crm_identity_coordinators,ell_aesthetics_private.crm_identity_events,
ell_aesthetics_private.crm_leads,ell_aesthetics_private.crm_lead_events
from public,anon,authenticated,service_role,ellas_booking_mail;

-- No automatic guessing, global lookup, or transitive merging.
-- Explicit pairing only: both client records must already exist and have their patient's consent.
create function ell_aesthetics_private.crm_link_patient_pair(p_first uuid,p_second uuid,p_consent boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); a_branch text; b_branch text; a_patient uuid; b_patient uuid; new_patient uuid;
begin
 if not ell_aesthetics_private.crm_aal2() or p_consent is distinct from true
 or p_first is null or p_second is null or p_first=p_second then return false; end if;
 -- Serialize identity changes to protect group membership; clinic-size workflow, not high-volume patient matching.
 perform pg_advisory_xact_lock(94287326);
 -- Deterministic row lock order protects simultaneous pairing requests.
 perform 1 from ell_aesthetics_private.crm_clients where id in(p_first,p_second) order by id for update;
 select branch into a_branch from ell_aesthetics_private.crm_clients where id=p_first;
 select branch into b_branch from ell_aesthetics_private.crm_clients where id=p_second;
 if a_branch is null or b_branch is null or a_branch=b_branch then return false; end if;
 if (select count(*) from ell_aesthetics_private.crm_identity_coordinators i
     join ell_aesthetics_private.crm_staff_branches b on b.staff_id=i.staff_id and b.branch=i.branch and b.access_role='operator'
     where i.staff_id=actor and i.branch in(a_branch,b_branch))<>2 then return false; end if;
 select patient_id into a_patient from ell_aesthetics_private.crm_patient_links where client_id=p_first;
 select patient_id into b_patient from ell_aesthetics_private.crm_patient_links where client_id=p_second;
 if a_patient is not null and b_patient is not null then
   -- Repeated same pairing is idempotent; distinct groups are never merged here.
   return a_patient=b_patient;
 elsif a_patient is not null or b_patient is not null then
   new_patient:=coalesce(a_patient,b_patient);
   -- A third branch requires authority in every existing branch, not just the selected pair.
   if exists(select 1 from ell_aesthetics_private.crm_patient_links l where l.patient_id=new_patient
      and not exists(select 1 from ell_aesthetics_private.crm_identity_coordinators c
       join ell_aesthetics_private.crm_staff_branches b on b.staff_id=c.staff_id and b.branch=c.branch and b.access_role='operator'
       where c.staff_id=actor and c.branch=l.branch)) then return false; end if;
   if exists(select 1 from ell_aesthetics_private.crm_patient_links where patient_id=new_patient and branch=case when a_patient is null then a_branch else b_branch end) then return false; end if;
   insert into ell_aesthetics_private.crm_patient_links(client_id,patient_id,branch,consent_version)
   values(case when a_patient is null then p_first else p_second end,new_patient,
       case when a_patient is null then a_branch else b_branch end,'identity-link-v1');
 else
   insert into ell_aesthetics_private.crm_patients default values returning id into new_patient;
   insert into ell_aesthetics_private.crm_patient_links(client_id,patient_id,branch,consent_version)
   values(p_first,new_patient,a_branch,'identity-link-v1'),(p_second,new_patient,b_branch,'identity-link-v1');
 end if;
 insert into ell_aesthetics_private.crm_identity_events(patient_id,first_client,second_client,actor,action)
 values(new_patient,least(p_first,p_second),greatest(p_first,p_second),actor,'link');
 return true;
end; $$;

create function ell_aesthetics_private.crm_lead_list(p_branch text) returns jsonb
language sql stable security definer set search_path='' as $$
 select case when ell_aesthetics_private.crm_aal2() and exists(
   select 1 from ell_aesthetics_private.crm_staff_branches where staff_id=auth.uid() and branch=p_branch
 ) then coalesce((select jsonb_agg(to_jsonb(q) order by q.created_at desc,q.id) from
   (select id,branch,name,email,phone,stage,created_at,converted_client_id from ell_aesthetics_private.crm_leads
    where branch=p_branch order by created_at desc,id limit 100) q),'[]'::jsonb) else null end
$$;
create function ell_aesthetics_private.crm_lead_create(p_branch text,p_name text,p_email text,p_phone text,p_consent boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); lid uuid;
begin
 if not ell_aesthetics_private.crm_aal2() or p_consent is distinct from true or not exists(
 select 1 from ell_aesthetics_private.crm_staff_branches where staff_id=actor and branch=p_branch and access_role='operator') then return false; end if;
 insert into ell_aesthetics_private.crm_leads(branch,name,email,phone,consent_version)
 values(p_branch,btrim(p_name),nullif(btrim(p_email),''),nullif(btrim(p_phone),''),'lead-staff-confirmed-v1') returning id into lid;
 insert into ell_aesthetics_private.crm_lead_events(lead_id,actor,next_stage) values(lid,actor,'new');
 return true;
exception when check_violation or not_null_violation then return false;
end; $$;
create function ell_aesthetics_private.crm_lead_change(p_branch text,p_id uuid,p_expected text,p_next text,p_consent boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); lead ell_aesthetics_private.crm_leads%rowtype; cid uuid;
begin
 if not ell_aesthetics_private.crm_aal2() or p_expected is null or p_next is null or not exists(
 select 1 from ell_aesthetics_private.crm_staff_branches where staff_id=actor and branch=p_branch and access_role='operator') then return false; end if;
 select * into lead from ell_aesthetics_private.crm_leads where id=p_id and branch=p_branch for update;
 if not found then return false; end if;
 if lead.stage='converted' and p_next='converted' and p_consent is true then return true; end if;
 if lead.stage is distinct from p_expected then return false; end if;
 if not ((lead.stage='new' and p_next in('contacted','closed'))
     or (lead.stage='contacted' and p_next in('consultation_planned','closed'))
     or (lead.stage='consultation_planned' and p_next in('consultation_completed','closed'))
     or (lead.stage='consultation_completed' and p_next in('converted','closed'))) then return false; end if;
 if p_next='converted' then
   if p_consent is distinct from true then return false; end if;
   -- Explicit conversion: no matching or merging by email/phone, no clinical record or marketing.
   insert into ell_aesthetics_private.crm_clients(branch,name,email,phone,consent_version)
   values(p_branch,lead.name,lead.email,lead.phone,'lead-converted-v1') returning id into cid;
   update ell_aesthetics_private.crm_leads set stage=p_next,converted_client_id=cid where id=p_id;
 else update ell_aesthetics_private.crm_leads set stage=p_next where id=p_id;
 end if;
 insert into ell_aesthetics_private.crm_lead_events(lead_id,actor,previous_stage,next_stage) values(p_id,actor,lead.stage,p_next);
 return true;
end; $$;
create function public.crm_link_patient_pair(p_first uuid,p_second uuid,p_consent boolean) returns boolean
 language sql security invoker set search_path='' as $$ select ell_aesthetics_private.crm_link_patient_pair(p_first,p_second,p_consent) $$;
create function public.crm_lead_list(p_branch text) returns jsonb
 language sql stable security invoker set search_path='' as $$ select ell_aesthetics_private.crm_lead_list(p_branch) $$;
create function public.crm_lead_create(p_branch text,p_name text,p_email text,p_phone text,p_consent boolean) returns boolean
 language sql security invoker set search_path='' as $$ select ell_aesthetics_private.crm_lead_create(p_branch,p_name,p_email,p_phone,p_consent) $$;
create function public.crm_lead_change(p_branch text,p_id uuid,p_expected text,p_next text,p_consent boolean) returns boolean
 language sql security invoker set search_path='' as $$ select ell_aesthetics_private.crm_lead_change(p_branch,p_id,p_expected,p_next,p_consent) $$;
revoke all on function ell_aesthetics_private.crm_link_patient_pair(uuid,uuid,boolean),public.crm_link_patient_pair(uuid,uuid,boolean),
ell_aesthetics_private.crm_lead_list(text),public.crm_lead_list(text),
ell_aesthetics_private.crm_lead_create(text,text,text,text,boolean),public.crm_lead_create(text,text,text,text,boolean),
ell_aesthetics_private.crm_lead_change(text,uuid,text,text,boolean),public.crm_lead_change(text,uuid,text,text,boolean)
from public,anon,authenticated,service_role,ellas_booking_mail;
grant execute on function ell_aesthetics_private.crm_link_patient_pair(uuid,uuid,boolean),public.crm_link_patient_pair(uuid,uuid,boolean),
ell_aesthetics_private.crm_lead_list(text),public.crm_lead_list(text),
ell_aesthetics_private.crm_lead_create(text,text,text,text,boolean),public.crm_lead_create(text,text,text,text,boolean),
ell_aesthetics_private.crm_lead_change(text,uuid,text,text,boolean),public.crm_lead_change(text,uuid,text,text,boolean)
to authenticated;

create function ell_aesthetics_private.crm_phase2_access() returns jsonb
language sql stable security definer set search_path='' as $$
 select case when ell_aesthetics_private.crm_aal2()
 then jsonb_agg(jsonb_build_object('branch',s.branch,'role',s.access_role,'coordinator',i.staff_id is not null and s.access_role='operator') order by s.branch)
 else null end from ell_aesthetics_private.crm_staff_branches s
 left join ell_aesthetics_private.crm_identity_coordinators i on i.staff_id=s.staff_id and i.branch=s.branch
 where s.staff_id=auth.uid()
$$;
create function public.crm_phase2_access() returns jsonb language sql stable security invoker set search_path='' as $$
 select ell_aesthetics_private.crm_phase2_access()
$$;
revoke all on function ell_aesthetics_private.crm_phase2_access(),public.crm_phase2_access() from public,anon,authenticated,service_role,ellas_booking_mail;
grant execute on function ell_aesthetics_private.crm_phase2_access(),public.crm_phase2_access() to authenticated;
