-- Phase 4: private consultation, structured clinical lifecycle and follow-up.
-- The original note/consent tables remain the record of authored clinical data.
-- No public routes, storage bucket, staff grants, sample records, or notification workers.
alter table ell_aesthetics_private.crm_treatment_plans add column originating_branch text;
update ell_aesthetics_private.crm_treatment_plans p set originating_branch=c.branch from ell_aesthetics_private.crm_clients c where c.id=p.client_id;
alter table ell_aesthetics_private.crm_treatment_plans alter column originating_branch set not null;
alter table ell_aesthetics_private.crm_treatment_plans add foreign key(client_id,originating_branch) references ell_aesthetics_private.crm_clients(id,branch);
alter table ell_aesthetics_private.crm_treatment_plans add unique(id,client_id,originating_branch);
alter table ell_aesthetics_private.crm_treatment_sessions add column originating_branch text;
update ell_aesthetics_private.crm_treatment_sessions s set originating_branch=p.originating_branch from ell_aesthetics_private.crm_treatment_plans p where p.id=s.plan_id;
alter table ell_aesthetics_private.crm_treatment_sessions alter column originating_branch set not null;
alter table ell_aesthetics_private.crm_treatment_sessions add unique(id,plan_id,originating_branch);
-- Keep older clinical note entry paths compatible, while deriving branch server-side.
create function ell_aesthetics_private.clinical_set_plan_branch() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if tg_op='UPDATE' and (new.client_id is distinct from old.client_id or new.originating_branch is distinct from old.originating_branch) then raise exception 'Clinical record origin is immutable'; end if;
 if tg_op='INSERT' then
   select branch into new.originating_branch from ell_aesthetics_private.crm_clients where id=new.client_id;
 end if;
 return new;
end $$;
create function ell_aesthetics_private.clinical_set_session_branch() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if tg_op='UPDATE' and (new.plan_id is distinct from old.plan_id or new.originating_branch is distinct from old.originating_branch) then raise exception 'Clinical record origin is immutable'; end if;
 if tg_op='INSERT' then
    select originating_branch into new.originating_branch from ell_aesthetics_private.crm_treatment_plans where id=new.plan_id;
 end if;
 return new;
end $$;
create trigger clinical_plan_origin before insert or update on ell_aesthetics_private.crm_treatment_plans for each row execute function ell_aesthetics_private.clinical_set_plan_branch();
create trigger clinical_session_origin before insert or update on ell_aesthetics_private.crm_treatment_sessions for each row execute function ell_aesthetics_private.clinical_set_session_branch();
create table ell_aesthetics_private.crm_consultations (
 id uuid primary key default gen_random_uuid(),
 client_id uuid not null,
 originating_branch text not null,
 doctor_id uuid not null,
 staff_id uuid not null references ell_aesthetics_private.crm_admins(staff_id),
 consent_id bigint not null references ell_aesthetics_private.crm_clinical_consents(id),
 booking_id uuid references ell_aesthetics_private.booking_ops(booking_id),
 manual_request_id uuid references ell_aesthetics_private.crm_manual_requests(id),
 check(booking_id is null or manual_request_id is null),
 consultation_notes text not null check(char_length(consultation_notes) between 1 and 4000),
 created_at timestamptz not null default now(),
 foreign key(client_id,originating_branch) references ell_aesthetics_private.crm_clients(id,branch),
 foreign key(doctor_id,originating_branch) references ell_aesthetics_private.crm_doctor_branches(doctor_id,branch),
 unique(id,client_id,originating_branch)
);
create index crm_consultations_client_time on ell_aesthetics_private.crm_consultations(client_id,created_at desc,id);
-- State extension keyed to the existing plan. No duplicated treatment/pricing or package balance.
create table ell_aesthetics_private.crm_plan_lifecycle (
 plan_id uuid primary key,
 client_id uuid not null,
 originating_branch text not null,
 consultation_id uuid not null,
 state text not null default 'draft' check(state in ('draft','active','completed','cancelled')),
 updated_at timestamptz not null default now(),
 foreign key(plan_id,client_id,originating_branch) references ell_aesthetics_private.crm_treatment_plans(id,client_id,originating_branch),
 foreign key(consultation_id,client_id,originating_branch) references ell_aesthetics_private.crm_consultations(id,client_id,originating_branch),
 unique(plan_id,client_id,originating_branch)
);
-- Lifecycle is distinct from immutable completed clinical session notes.
-- A scheduled session may be associated with an already verified doctor appointment.
create table ell_aesthetics_private.crm_session_lifecycle (
 id uuid primary key default gen_random_uuid(),
 plan_id uuid not null,
 client_id uuid not null,
 originating_branch text not null,
 doctor_id uuid not null,
 booking_id uuid references ell_aesthetics_private.crm_doctor_appointments(booking_id),
 manual_request_id uuid references ell_aesthetics_private.crm_doctor_appointments(manual_request_id),
 check(booking_id is null or manual_request_id is null),
 state text not null default 'planned' check(state in ('planned','started','completed','cancelled')),
 treatment_session_id uuid unique,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 foreign key(plan_id,client_id,originating_branch) references ell_aesthetics_private.crm_plan_lifecycle(plan_id,client_id,originating_branch),
 foreign key(doctor_id,originating_branch) references ell_aesthetics_private.crm_doctor_branches(doctor_id,branch),
 foreign key(treatment_session_id,plan_id,originating_branch) references ell_aesthetics_private.crm_treatment_sessions(id,plan_id,originating_branch),
 check((state='completed')=(treatment_session_id is not null)),
 unique(id,client_id,originating_branch)
);
create index crm_session_lifecycle_plan_state on ell_aesthetics_private.crm_session_lifecycle(plan_id,state);
create unique index crm_session_lifecycle_booking_active on ell_aesthetics_private.crm_session_lifecycle(booking_id) where state<>'cancelled' and booking_id is not null;
create unique index crm_session_lifecycle_manual_active on ell_aesthetics_private.crm_session_lifecycle(manual_request_id) where state<>'cancelled' and manual_request_id is not null;
-- One outcome per structured session, immutable with explicit repeat booking attestation.
create table ell_aesthetics_private.crm_clinical_followup_outcomes (
 id uuid primary key default gen_random_uuid(),
 session_id uuid not null unique,
 client_id uuid not null,
 originating_branch text not null,
 outcome text not null check(outcome in ('completed','needs_review','unable_to_reach','repeat_booked')),
 repeat_client_id uuid,
 repeat_booking_id uuid unique references ell_aesthetics_private.booking_ops(booking_id),
 repeat_manual_request_id uuid unique references ell_aesthetics_private.crm_manual_requests(id),
 repeat_link_version text check(repeat_link_version ~ '^[a-zA-Z0-9._-]{1,40}$'),
 staff_id uuid not null references ell_aesthetics_private.crm_admins(staff_id),
 created_at timestamptz not null default now(),
 foreign key(session_id,client_id,originating_branch) references ell_aesthetics_private.crm_session_lifecycle(id,client_id,originating_branch),
 foreign key(repeat_client_id,originating_branch) references ell_aesthetics_private.crm_clients(id,branch),
 check((outcome='repeat_booked' and repeat_client_id is not null and repeat_link_version is not null and ((repeat_booking_id is not null and repeat_manual_request_id is null and repeat_client_id<>client_id) or (repeat_booking_id is null and repeat_manual_request_id is not null)))
    or (outcome<>'repeat_booked' and repeat_client_id is null and repeat_booking_id is null and repeat_manual_request_id is null and repeat_link_version is null))
);
create index crm_clinical_followup_client_time on ell_aesthetics_private.crm_clinical_followup_outcomes(client_id,created_at desc);
-- Reserve new progress-photo metadata only. No object path, upload or access grant.
alter table ell_aesthetics_private.crm_clinical_photos drop constraint crm_clinical_photos_phase_check;
alter table ell_aesthetics_private.crm_clinical_photos add check(phase in ('before','progress','after'));
alter table ell_aesthetics_private.crm_clinical_photos add column storage_state text not null default 'metadata_only' check(storage_state in ('metadata_only','quarantined','verified_private'));
alter table ell_aesthetics_private.crm_clinical_photos add column content_type text check(content_type in ('image/jpeg','image/png','image/webp'));
alter table ell_aesthetics_private.crm_clinical_photos add column byte_count integer check(byte_count between 1 and 10485760);
alter table ell_aesthetics_private.crm_clinical_photos add column sha256 text check(sha256 ~ '^[a-f0-9]{64}$');
alter table ell_aesthetics_private.crm_clinical_photos add check(storage_state='metadata_only' or (content_type is not null and byte_count is not null and sha256 is not null));
-- Clinical audit extension uses the existing audit sink, with opaque reference and origin only.
alter table ell_aesthetics_private.crm_clinical_audit drop constraint crm_clinical_audit_event_check;
alter table ell_aesthetics_private.crm_clinical_audit add check(event in ('read','consent','profile','plan','session','consultation','plan_state','session_state','followup_outcome','lifecycle_read'));
alter table ell_aesthetics_private.crm_clinical_audit add column record_id uuid;
alter table ell_aesthetics_private.crm_clinical_audit add column originating_branch text;
update ell_aesthetics_private.crm_clinical_audit a set originating_branch=c.branch from ell_aesthetics_private.crm_clients c where c.id=a.client_id;
alter table ell_aesthetics_private.crm_clinical_audit alter column originating_branch set not null;
alter table ell_aesthetics_private.crm_clinical_audit add foreign key(client_id,originating_branch) references ell_aesthetics_private.crm_clients(id,branch);
create trigger clinical_audit_origin before insert or update on ell_aesthetics_private.crm_clinical_audit for each row execute function ell_aesthetics_private.clinical_set_plan_branch();

-- Each new private table is closed even to service-role API access.
do $$
declare t text;
begin
 foreach t in array array['crm_consultations','crm_plan_lifecycle','crm_session_lifecycle','crm_clinical_followup_outcomes'] loop
   execute format('alter table ell_aesthetics_private.%I enable row level security',t);
   execute format('revoke all on ell_aesthetics_private.%I from public,anon,authenticated,service_role,ellas_booking_mail',t);
 end loop;
end $$;
revoke all on function ell_aesthetics_private.clinical_set_plan_branch(),ell_aesthetics_private.clinical_set_session_branch() from public,anon,authenticated,service_role,ellas_booking_mail;
-- Use immutable source-client branch, explicit patient assignment, existing active MFA session.
-- Recheck after serializing against consent changes, using the same client row lock as phase 1.
create function ell_aesthetics_private.clinical_lifecycle_action(p_branch text,p_client uuid,p_action text,p_record uuid,p_expected text,p_next text,p_service text,p_notes text,p_booking uuid,p_followup_due date,p_repeat_client uuid,p_repeat_version text,p_repeat_attested boolean,p_manual uuid default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); doctor uuid; record_consent bigint; treatment_consent bigint; rid uuid; sid uuid; previous text; result_event text;
begin
 if not ell_aesthetics_private.clinical_patient_ok(p_branch,p_client) or (p_manual is not null and p_booking is not null) then return null; end if;
 -- Repeat links are separately attested and need authority over BOTH independently assigned records.
 if p_action='followup' and p_next='repeat_booked' then
   if p_repeat_attested is distinct from true or p_repeat_client is null or (p_booking is not null and p_repeat_client=p_client)
       or not ell_aesthetics_private.clinical_patient_ok(p_branch,p_repeat_client) then return null; end if;
   perform 1 from ell_aesthetics_private.crm_clients where id in(p_client,p_repeat_client) order by id for update;
 else
   perform 1 from ell_aesthetics_private.crm_clients where id=p_client for update;
 end if;
 if not ell_aesthetics_private.clinical_patient_ok(p_branch,p_client) then return null; end if;
 select doctor_id into doctor from ell_aesthetics_private.crm_clinicians where staff_id=actor and branch=p_branch and active;
 record_consent:=ell_aesthetics_private.clinical_current_consent(p_client,'clinical_record');
 treatment_consent:=ell_aesthetics_private.clinical_current_consent(p_client,'treatment');
 if record_consent is null then return null; end if;
 if p_action='consultation' then
   if p_notes is null or char_length(btrim(p_notes)) not between 1 and 4000 then return null; end if;
   if p_booking is not null and not exists(select 1 from ell_aesthetics_private.crm_clients c
     join ell_aesthetics_private.crm_doctor_appointments a on a.booking_id=c.source_booking_id
     where c.id=p_client and c.branch=p_branch and a.booking_id=p_booking and a.branch=p_branch and a.doctor_id=doctor and a.state in ('scheduled','closed')) then return null; end if;
   if p_manual is not null and not exists(select 1 from ell_aesthetics_private.crm_manual_requests m join ell_aesthetics_private.crm_doctor_appointments a on a.manual_request_id=m.id
       where m.id=p_manual and m.client_id=p_client and m.branch=p_branch and a.branch=p_branch and a.doctor_id=doctor and a.state in ('scheduled','closed')) then return null; end if;
   insert into ell_aesthetics_private.crm_consultations(client_id,originating_branch,doctor_id,staff_id,consent_id,booking_id,manual_request_id,consultation_notes)
    values(p_client,p_branch,doctor,actor,record_consent,p_booking,p_manual,btrim(p_notes)) returning id into rid;
   result_event:='consultation';
 elsif p_action='plan_create' then
   if treatment_consent is null or p_notes is null or char_length(btrim(p_notes)) not between 1 and 4000 or
       not exists(select 1 from ell_aesthetics_private.crm_consultations where id=p_record and client_id=p_client and originating_branch=p_branch)
       or not exists(select 1 from ell_aesthetics_private.crm_services where slug=p_service) then return null; end if;
   insert into ell_aesthetics_private.crm_treatment_plans(client_id,staff_id,consent_id,service,plan_notes) values(p_client,actor,treatment_consent,p_service,btrim(p_notes)) returning id into rid;
   insert into ell_aesthetics_private.crm_plan_lifecycle(plan_id,client_id,originating_branch,consultation_id) values(rid,p_client,p_branch,p_record);
   result_event:='plan_state';
 elsif p_action='plan_transition' then
   select state into previous from ell_aesthetics_private.crm_plan_lifecycle where plan_id=p_record and client_id=p_client and originating_branch=p_branch;
   if not found or previous is distinct from p_expected or p_next is null or not ((previous='draft' and p_next in ('active','cancelled')) or (previous='active' and p_next in ('completed','cancelled'))) then return null; end if;
   if p_next in ('active','completed') and treatment_consent is null then return null; end if;
   if p_next in ('completed','cancelled') and exists(select 1 from ell_aesthetics_private.crm_session_lifecycle where plan_id=p_record and state in ('planned','started')) then return null; end if;
   if p_next='completed' and not exists(select 1 from ell_aesthetics_private.crm_session_lifecycle where plan_id=p_record and state='completed') then return null; end if;
   update ell_aesthetics_private.crm_plan_lifecycle set state=p_next,updated_at=now() where plan_id=p_record returning plan_id into rid;
   result_event:='plan_state';
 elsif p_action='session_plan' then
   if treatment_consent is null or not exists(select 1 from ell_aesthetics_private.crm_plan_lifecycle where plan_id=p_record and client_id=p_client and originating_branch=p_branch and state='active') then return null; end if;
   if p_booking is not null and not exists(select 1 from ell_aesthetics_private.crm_clients c join ell_aesthetics_private.crm_doctor_appointments a on a.booking_id=c.source_booking_id
     where c.id=p_client and c.branch=p_branch and a.booking_id=p_booking and a.branch=p_branch and a.doctor_id=doctor and a.state='scheduled') then return null; end if;
   if p_manual is not null and not exists(select 1 from ell_aesthetics_private.crm_manual_requests m join ell_aesthetics_private.crm_doctor_appointments a on a.manual_request_id=m.id
       where m.id=p_manual and m.client_id=p_client and m.branch=p_branch and a.branch=p_branch and a.doctor_id=doctor and a.state='scheduled') then return null; end if;
   insert into ell_aesthetics_private.crm_session_lifecycle(plan_id,client_id,originating_branch,doctor_id,booking_id,manual_request_id) values(p_record,p_client,p_branch,doctor,p_booking,p_manual) returning id into rid;
   result_event:='session_state';
 elsif p_action='session_transition' then
   select s.state,s.plan_id into previous,sid from ell_aesthetics_private.crm_session_lifecycle s join ell_aesthetics_private.crm_plan_lifecycle p on p.plan_id=s.plan_id
     where s.id=p_record and s.client_id=p_client and s.originating_branch=p_branch and s.doctor_id=doctor and p.state='active';
   if not found or previous is distinct from p_expected or p_next is null or not ((previous='planned' and p_next in ('started','cancelled')) or (previous='started' and p_next in ('completed','cancelled'))) then return null; end if;
   if p_next in ('started','completed') and treatment_consent is null then return null; end if;
   if p_next in ('started','completed') and exists(select 1 from ell_aesthetics_private.crm_session_lifecycle s join ell_aesthetics_private.crm_doctor_appointments a on a.booking_id=s.booking_id or a.manual_request_id=s.manual_request_id
       where s.id=p_record and (a.state='cancelled' or a.branch<>p_branch or a.doctor_id<>doctor)) then return null; end if;
   if p_next='completed' then
      if p_notes is null or char_length(btrim(p_notes)) not between 1 and 4000 or (p_followup_due is not null and p_followup_due not between (now() at time zone 'Asia/Karachi')::date and (now() at time zone 'Asia/Karachi')::date+365) then return null; end if;
      insert into ell_aesthetics_private.crm_treatment_sessions(plan_id,staff_id,consent_id,session_notes,followup_due)
       values(sid,actor,treatment_consent,btrim(p_notes),p_followup_due) returning id into sid;
   else sid:=null; end if;
   update ell_aesthetics_private.crm_session_lifecycle set state=p_next,treatment_session_id=sid,updated_at=now() where id=p_record returning id into rid;
   result_event:='session_state';
 elsif p_action='followup' then
   if p_next is null or p_next not in ('completed','needs_review','unable_to_reach','repeat_booked')
      or not exists(select 1 from ell_aesthetics_private.crm_session_lifecycle where id=p_record and client_id=p_client and originating_branch=p_branch and state='completed') then return null; end if;
   if p_next='repeat_booked' then
     if not ell_aesthetics_private.clinical_patient_ok(p_branch,p_repeat_client) or p_repeat_version is null or p_repeat_version !~ '^[a-zA-Z0-9._-]{1,40}$'
       or not ((p_booking is not null and exists(select 1 from ell_aesthetics_private.crm_clients c join ell_aesthetics_private.booking_ops o on o.booking_id=c.source_booking_id
         join public.booking_intake b on b.id=o.booking_id and b.state='submitted' join ell_aesthetics_private.crm_session_lifecycle s on s.id=p_record
         where c.id=p_repeat_client and c.branch=p_branch and o.booking_id=p_booking and b.branch=p_branch and o.status='confirmed' and b.created_at>=s.updated_at)) or (p_manual is not null and exists(select 1 from ell_aesthetics_private.crm_manual_requests m join ell_aesthetics_private.crm_session_lifecycle s on s.id=p_record
         where m.id=p_manual and m.client_id=p_repeat_client and m.branch=p_branch and m.status='confirmed' and m.created_at>=s.updated_at and m.id is distinct from s.manual_request_id)))
       then return null; end if;
   elsif p_repeat_client is not null or p_booking is not null or p_manual is not null or p_repeat_version is not null then return null;
   end if;
   insert into ell_aesthetics_private.crm_clinical_followup_outcomes(session_id,client_id,originating_branch,outcome,repeat_client_id,repeat_booking_id,repeat_manual_request_id,repeat_link_version,staff_id)
     values(p_record,p_client,p_branch,p_next,p_repeat_client,p_booking,p_manual,p_repeat_version,actor) returning id into rid;
   result_event:='followup_outcome';
 else return null; end if;
 insert into ell_aesthetics_private.crm_clinical_audit(client_id,actor,event,record_id,originating_branch) values(p_client,actor,result_event,rid,p_branch);
 return rid;
exception when check_violation or not_null_violation or foreign_key_violation or unique_violation then return null;
end $$;

create function ell_aesthetics_private.clinical_lifecycle_read(p_branch text,p_client uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 if not ell_aesthetics_private.clinical_patient_ok(p_branch,p_client) then return null; end if;
 perform 1 from ell_aesthetics_private.crm_clients where id=p_client for update;
 if not ell_aesthetics_private.clinical_patient_ok(p_branch,p_client) or ell_aesthetics_private.clinical_current_consent(p_client,'clinical_record') is null then return null; end if;
 insert into ell_aesthetics_private.crm_clinical_audit(client_id,actor,event,originating_branch) values(p_client,auth.uid(),'lifecycle_read',p_branch);
 return jsonb_build_object(
  'consultations',(select coalesce(jsonb_agg(to_jsonb(z)),'[]'::jsonb) from (select id,doctor_id,consultation_notes,created_at from ell_aesthetics_private.crm_consultations where client_id=p_client and originating_branch=p_branch order by created_at desc,id limit 100)z),
  'plans',(select coalesce(jsonb_agg(to_jsonb(z)),'[]'::jsonb) from (select l.plan_id,l.consultation_id,l.state,p.service,p.plan_notes,p.created_at from ell_aesthetics_private.crm_plan_lifecycle l join ell_aesthetics_private.crm_treatment_plans p on p.id=l.plan_id where l.client_id=p_client and l.originating_branch=p_branch order by p.created_at desc,l.plan_id limit 100)z),
  'sessions',(select coalesce(jsonb_agg(to_jsonb(z)),'[]'::jsonb) from (select l.id,l.plan_id,l.doctor_id,l.state,l.created_at,s.session_notes,s.followup_due from ell_aesthetics_private.crm_session_lifecycle l left join ell_aesthetics_private.crm_treatment_sessions s on s.id=l.treatment_session_id where l.client_id=p_client and l.originating_branch=p_branch order by l.created_at desc,l.id limit 100)z),
  -- Never reveal another client's identity or details, even after an attested linkage.
  'followups',(select coalesce(jsonb_agg(to_jsonb(z)),'[]'::jsonb) from (select session_id,outcome,created_at from ell_aesthetics_private.crm_clinical_followup_outcomes where client_id=p_client and originating_branch=p_branch order by created_at desc,id limit 100)z)
 );
end $$;
create function public.clinical_lifecycle_action(p_branch text,p_client uuid,p_action text,p_record uuid,p_expected text,p_next text,p_service text,p_notes text,p_booking uuid,p_followup_due date,p_repeat_client uuid,p_repeat_version text,p_repeat_attested boolean,p_manual uuid default null)
 returns uuid language sql security invoker set search_path='' as $$select ell_aesthetics_private.clinical_lifecycle_action(p_branch,p_client,p_action,p_record,p_expected,p_next,p_service,p_notes,p_booking,p_followup_due,p_repeat_client,p_repeat_version,p_repeat_attested,p_manual)$$;
create function public.clinical_lifecycle_read(p_branch text,p_client uuid)
 returns jsonb language sql security invoker set search_path='' as $$select ell_aesthetics_private.clinical_lifecycle_read(p_branch,p_client)$$;
revoke all on function ell_aesthetics_private.clinical_lifecycle_action(text,uuid,text,uuid,text,text,text,text,uuid,date,uuid,text,boolean,uuid),public.clinical_lifecycle_action(text,uuid,text,uuid,text,text,text,text,uuid,date,uuid,text,boolean,uuid),ell_aesthetics_private.clinical_lifecycle_read(text,uuid),public.clinical_lifecycle_read(text,uuid) from public,anon,authenticated,service_role,ellas_booking_mail;
-- Schema-only phase: no EXECUTE grants on new entrypoints until frontend/access review.
-- Existing phase-one RPCs remain backward-compatible and feature-flag disabled.

-- The old note-only path cannot create a session against a structured plan.
create or replace function ell_aesthetics_private.clinical_action(p_branch text,p_client uuid,p_action text,p_kind text,p_version text,p_granted boolean,p_notes text,p_service text,p_plan uuid,p_followup date) returns boolean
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
        or exists(select 1 from ell_aesthetics_private.crm_plan_lifecycle where plan_id=p_plan)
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

