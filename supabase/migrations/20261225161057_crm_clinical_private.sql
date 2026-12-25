-- Clinical records do not belong in the contact CRM, agent search, or public website.
-- Membership and patient assignment are provisioned by trusted administrators only.
create table ell_aesthetics_private.crm_clinicians (
  staff_id uuid not null references ell_aesthetics_private.crm_admins(staff_id),
  doctor_id uuid not null,
  branch text not null,
  active boolean not null default false,
  primary key(staff_id,branch),
  foreign key(doctor_id,branch) references ell_aesthetics_private.crm_doctor_branches(doctor_id,branch)
);
create table ell_aesthetics_private.crm_clinical_assignments (
  staff_id uuid not null,
  branch text not null,
  client_id uuid not null references ell_aesthetics_private.crm_clients(id),
  active boolean not null default false,
  primary key(staff_id,branch,client_id),
  foreign key(staff_id,branch) references ell_aesthetics_private.crm_clinicians(staff_id,branch)
);
create index crm_clinical_assign_client on ell_aesthetics_private.crm_clinical_assignments(client_id);
-- Append-only records keep prior versions independently auditable.
create table ell_aesthetics_private.crm_clinical_consents (
  id bigint generated always as identity primary key,
  client_id uuid not null references ell_aesthetics_private.crm_clients(id),
  kind text not null check(kind in ('clinical_record','treatment','clinical_photo','marketing')),
  version text not null check(version ~ '^[a-zA-Z0-9._-]{1,40}$'),
  granted boolean not null,
  staff_id uuid not null references ell_aesthetics_private.crm_admins(staff_id),
  created_at timestamptz not null default now()
);
create index crm_clinical_consents_latest on ell_aesthetics_private.crm_clinical_consents(client_id,kind,id desc);
create table ell_aesthetics_private.crm_medical_profiles (
  id bigint generated always as identity primary key,
  client_id uuid not null references ell_aesthetics_private.crm_clients(id),
  consent_id bigint not null references ell_aesthetics_private.crm_clinical_consents(id),
  staff_id uuid not null references ell_aesthetics_private.crm_admins(staff_id),
  history text not null check(char_length(history) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index crm_medical_profiles_latest on ell_aesthetics_private.crm_medical_profiles(client_id,id desc);
create table ell_aesthetics_private.crm_treatment_plans (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references ell_aesthetics_private.crm_clients(id),
  staff_id uuid not null references ell_aesthetics_private.crm_admins(staff_id),
  consent_id bigint not null references ell_aesthetics_private.crm_clinical_consents(id),
  service text not null references ell_aesthetics_private.crm_services(slug),
  plan_notes text not null check(char_length(plan_notes) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index crm_treatment_plans_by_client on ell_aesthetics_private.crm_treatment_plans(client_id,created_at desc);
create table ell_aesthetics_private.crm_treatment_sessions (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references ell_aesthetics_private.crm_treatment_plans(id),
  staff_id uuid not null references ell_aesthetics_private.crm_admins(staff_id),
  consent_id bigint not null references ell_aesthetics_private.crm_clinical_consents(id),
  session_notes text not null check(char_length(session_notes) between 1 and 4000),
  followup_due date,
  created_at timestamptz not null default now()
);
create index crm_treatment_sessions_by_plan on ell_aesthetics_private.crm_treatment_sessions(plan_id,created_at desc);
-- No bucket, object, upload, signed URL, or public image is created here.
-- Object metadata reserved for a separately reviewed private upload workflow.
create table ell_aesthetics_private.crm_clinical_photos (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references ell_aesthetics_private.crm_treatment_sessions(id),
  consent_id bigint not null references ell_aesthetics_private.crm_clinical_consents(id),
  phase text not null check(phase in ('before','after')),
  object_key uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now()
);
create index crm_clinical_photo_by_session on ell_aesthetics_private.crm_clinical_photos(session_id);
create table ell_aesthetics_private.crm_clinical_audit (
  id bigint generated always as identity primary key,
  client_id uuid not null references ell_aesthetics_private.crm_clients(id),
  actor uuid not null,
  event text not null check(event in ('read','consent','profile','plan','session')),
  created_at timestamptz not null default now()
);
create index crm_clinical_audit_patient on ell_aesthetics_private.crm_clinical_audit(client_id,created_at desc);
do $$
declare t text;
begin
  foreach t in array array['crm_clinicians','crm_clinical_assignments','crm_clinical_consents','crm_medical_profiles','crm_treatment_plans','crm_treatment_sessions','crm_clinical_photos','crm_clinical_audit'] loop
    execute format('alter table ell_aesthetics_private.%I enable row level security',t);
    execute format('revoke all on ell_aesthetics_private.%I from public,anon,authenticated,service_role,ellas_booking_mail',t);
  end loop;
end $$;
-- A clinician must be active, verified, rostered for this branch, and separately
-- assigned to the patient in that branch. Ordinary CRM operators cannot access these tables.
create function ell_aesthetics_private.clinical_branch_ok(p_branch text) returns boolean
language sql stable security invoker set search_path='' as $$
select ell_aesthetics_private.crm_aal2() and exists (
  select 1 from ell_aesthetics_private.crm_clinicians c
  join ell_aesthetics_private.crm_doctors d on d.id=c.doctor_id and d.active and d.verified_at is not null
  join ell_aesthetics_private.crm_staff_branches b on b.staff_id=c.staff_id and b.branch=c.branch
  where c.staff_id=auth.uid() and c.branch=p_branch and c.active
)
$$;
create function ell_aesthetics_private.clinical_patient_ok(p_branch text,p_client uuid) returns boolean
language sql stable security invoker set search_path='' as $$
select ell_aesthetics_private.clinical_branch_ok(p_branch) and exists (
  select 1 from ell_aesthetics_private.crm_clinical_assignments a
  join ell_aesthetics_private.crm_clients p on p.id=a.client_id and p.branch=a.branch
  where a.staff_id=auth.uid() and a.branch=p_branch and a.client_id=p_client and a.active
)
$$;
create function ell_aesthetics_private.clinical_current_consent(p_client uuid,p_kind text) returns bigint
language sql stable security invoker set search_path='' as $$
  select case when granted then id else null end
  from ell_aesthetics_private.crm_clinical_consents
  where client_id=p_client and kind=p_kind order by id desc limit 1
$$;
create function ell_aesthetics_private.clinical_directory() returns jsonb
language sql stable security definer set search_path='' as $$
select case when count(*)=0 then null else jsonb_build_object(
 'branches',jsonb_agg(c.branch order by c.branch),
 'patients',(select coalesce(jsonb_agg(to_jsonb(p)),'[]'::jsonb) from (
    select a.client_id,c.name,c.branch from ell_aesthetics_private.crm_clinical_assignments a
    join ell_aesthetics_private.crm_clients c on c.id=a.client_id and c.branch=a.branch
    where a.staff_id=auth.uid() and a.active and ell_aesthetics_private.clinical_branch_ok(c.branch)
    order by c.branch,c.name,c.id limit 100
 )p)
) end
from ell_aesthetics_private.crm_clinicians c where c.staff_id=auth.uid() and ell_aesthetics_private.clinical_branch_ok(c.branch)
$$;
create function ell_aesthetics_private.clinical_snapshot(p_branch text,p_client uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare consent bigint;
begin
 if not ell_aesthetics_private.clinical_patient_ok(p_branch,p_client) then return null; end if;
 -- Serialize consent and clinical writes against one client record.
 perform 1 from ell_aesthetics_private.crm_clients where id=p_client for update;
 if not ell_aesthetics_private.clinical_patient_ok(p_branch,p_client) then return null; end if;
 consent:=ell_aesthetics_private.clinical_current_consent(p_client,'clinical_record');
 insert into ell_aesthetics_private.crm_clinical_audit(client_id,actor,event) values(p_client,auth.uid(),'read');
 return jsonb_build_object(
   'patient',(select name from ell_aesthetics_private.crm_clients where id=p_client),
   'branch',p_branch,
   'consents',(select coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) from (
     select distinct on(c.kind) c.id::text,c.kind,c.version,c.granted,c.created_at from ell_aesthetics_private.crm_clinical_consents c
     where c.client_id=p_client order by c.kind,c.id desc
   )t),
   'doctors',(select coalesce(jsonb_agg(jsonb_build_object('name',d.name,'designation',d.designation)),'[]'::jsonb)
     from ell_aesthetics_private.crm_doctors d join ell_aesthetics_private.crm_doctor_branches b on d.id=b.doctor_id
     where b.branch=p_branch and d.active and d.verified_at is not null),
   'services',(select coalesce(jsonb_agg(jsonb_build_object('slug',slug,'name',name) order by name),'[]'::jsonb) from ell_aesthetics_private.crm_services),
   'profile',case when consent is null then null else (select jsonb_build_object('history',history,'created_at',created_at) from ell_aesthetics_private.crm_medical_profiles where client_id=p_client order by id desc limit 1) end,
   'plans',case when consent is null then '[]'::jsonb else (
      select coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) from (
       select p.id,p.service,p.plan_notes,p.created_at,
        (select coalesce(jsonb_agg(to_jsonb(s)),'[]'::jsonb) from (
          select id,session_notes,followup_due,created_at from ell_aesthetics_private.crm_treatment_sessions where plan_id=p.id order by created_at desc,id limit 100
        )s) sessions
       from ell_aesthetics_private.crm_treatment_plans p where p.client_id=p_client order by p.created_at desc,p.id limit 100
      )t
   )end,
   -- Do not return storage keys; only entry metadata with currently valid precise photo consent.
   'photos',case when consent is null then '[]'::jsonb else (
     select coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) from (
       select f.id,f.phase,f.created_at from ell_aesthetics_private.crm_clinical_photos f
       join ell_aesthetics_private.crm_treatment_sessions s on s.id=f.session_id
       join ell_aesthetics_private.crm_treatment_plans p on p.id=s.plan_id
       where p.client_id=p_client and f.consent_id=ell_aesthetics_private.clinical_current_consent(p_client,'clinical_photo')
       order by f.created_at desc,f.id limit 100
    )t
   )end
 );
end $$;
-- Input is explicit and narrow. Caller cannot set identity, a patient's actual branch, audit timestamps, or role. The verified form version is recorded verbatim.
create function ell_aesthetics_private.clinical_action(p_branch text,p_client uuid,p_action text,p_kind text,p_version text,p_granted boolean,p_notes text,p_service text,p_plan uuid,p_followup date) returns boolean
language plpgsql security definer set search_path='' as $$
declare consent bigint; clinical_consent bigint;
begin
 if not ell_aesthetics_private.clinical_patient_ok(p_branch,p_client) then return false; end if;
 perform 1 from ell_aesthetics_private.crm_clients where id=p_client for update;
 if not ell_aesthetics_private.clinical_patient_ok(p_branch,p_client) then return false; end if;
 if p_action='consent' then
   if p_kind not in ('clinical_record','treatment','clinical_photo','marketing') or p_version is null
      or p_version !~ '^[a-zA-Z0-9._-]{1,40}$' or p_granted is null then return false; end if;
   insert into ell_aesthetics_private.crm_clinical_consents(client_id,kind,version,granted,staff_id)
    values(p_client,p_kind,p_version,p_granted,auth.uid());
 else
   clinical_consent:=ell_aesthetics_private.clinical_current_consent(p_client,'clinical_record');
   if clinical_consent is null or p_notes is null or char_length(btrim(p_notes)) not between 1 and 4000 then return false; end if;
   if p_action='profile' then
     insert into ell_aesthetics_private.crm_medical_profiles(client_id,consent_id,staff_id,history)
      values(p_client,clinical_consent,auth.uid(),btrim(p_notes));
   elsif p_action='plan' then
     consent:=ell_aesthetics_private.clinical_current_consent(p_client,'treatment');
     if consent is null or not exists(select 1 from ell_aesthetics_private.crm_services where slug=p_service) then return false; end if;
     insert into ell_aesthetics_private.crm_treatment_plans(client_id,staff_id,consent_id,service,plan_notes)
      values(p_client,auth.uid(),consent,p_service,btrim(p_notes));
   elsif p_action='session' then
     consent:=ell_aesthetics_private.clinical_current_consent(p_client,'treatment');
     if consent is null or not exists(select 1 from ell_aesthetics_private.crm_treatment_plans where id=p_plan and client_id=p_client)
        or (p_followup is not null and (p_followup < (now() at time zone 'Asia/Karachi')::date or p_followup > (now() at time zone 'Asia/Karachi')::date+365)) then return false; end if;
     insert into ell_aesthetics_private.crm_treatment_sessions(plan_id,staff_id,consent_id,session_notes,followup_due)
      values(p_plan,auth.uid(),consent,btrim(p_notes),p_followup);
   else return false;
   end if;
 end if;
 insert into ell_aesthetics_private.crm_clinical_audit(client_id,actor,event) values(p_client,auth.uid(),p_action);
 return true;
exception when check_violation or not_null_violation or foreign_key_violation then return false;
end $$;

create function public.clinical_directory() returns jsonb
language sql security invoker set search_path='' as $$select ell_aesthetics_private.clinical_directory()$$;
create function public.clinical_snapshot(p_branch text,p_client uuid) returns jsonb
language sql security invoker set search_path='' as $$select ell_aesthetics_private.clinical_snapshot(p_branch,p_client)$$;
create function public.clinical_action(p_branch text,p_client uuid,p_action text,p_kind text,p_version text,p_granted boolean,p_notes text,p_service text,p_plan uuid,p_followup date) returns boolean
language sql security invoker set search_path='' as $$select ell_aesthetics_private.clinical_action(p_branch,p_client,p_action,p_kind,p_version,p_granted,p_notes,p_service,p_plan,p_followup)$$;
revoke all on function ell_aesthetics_private.clinical_branch_ok(text),ell_aesthetics_private.clinical_patient_ok(text,uuid),
 ell_aesthetics_private.clinical_current_consent(uuid,text) from public,anon,authenticated,service_role,ellas_booking_mail;
revoke all on function ell_aesthetics_private.clinical_directory(),public.clinical_directory(),
 ell_aesthetics_private.clinical_snapshot(text,uuid),public.clinical_snapshot(text,uuid),
 ell_aesthetics_private.clinical_action(text,uuid,text,text,text,boolean,text,text,uuid,date),public.clinical_action(text,uuid,text,text,text,boolean,text,text,uuid,date)
 from public,anon,authenticated,service_role,ellas_booking_mail;
grant execute on function ell_aesthetics_private.clinical_directory(),public.clinical_directory(),
 ell_aesthetics_private.clinical_snapshot(text,uuid),public.clinical_snapshot(text,uuid),
 ell_aesthetics_private.clinical_action(text,uuid,text,text,text,boolean,text,text,uuid,date),public.clinical_action(text,uuid,text,text,text,boolean,text,text,uuid,date) to authenticated;
