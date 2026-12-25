-- Phase 6: consent-aware planning ONLY. No sender, credentials, API dispatch or scheduled job.
-- The Phase 3 appointment-reminder queue remains separate and is not duplicated here.
create table ell_aesthetics_private.crm_automation_roles (
 staff_id uuid not null references ell_aesthetics_private.crm_admins(staff_id),
 branch text not null check(branch in('Multan','Karachi','Bahawalpur')),
 access_role text not null check(access_role in('operator','supervisor')),
 primary key(staff_id,branch)
);
create table ell_aesthetics_private.crm_automation_templates (
 template_key text not null, channel text not null check(channel in('email','whatsapp')),
 purpose text not null check(purpose in('followup','retention')),
 provider text not null default 'brevo' check(provider='brevo'),
 primary key(template_key,channel,purpose)
);
-- Stable identifiers for generic, non-clinical future copy. Not provider template IDs.
insert into ell_aesthetics_private.crm_automation_templates(template_key,channel,purpose)
 select t.k,c.channel,t.purpose from(values('followup-v1','followup'),('retention-v1','retention'))t(k,purpose)
 cross join(values('email'),('whatsapp'))c(channel);
create table ell_aesthetics_private.crm_automation_settings (
 branch text not null check(branch in('Multan','Karachi','Bahawalpur')),
 template_key text not null, channel text not null, purpose text not null,
 enabled boolean not null default false, approved_by uuid, approved_at timestamptz,
 primary key(branch,template_key,channel,purpose),
 foreign key(template_key,channel,purpose) references ell_aesthetics_private.crm_automation_templates(template_key,channel,purpose),
 check(not enabled or (approved_by is not null and approved_at is not null))
);
create table ell_aesthetics_private.crm_channel_preferences (
 client_id uuid not null, branch text not null, channel text not null check(channel in('email','whatsapp')),
 purpose text not null check(purpose in('followup','retention')),
 opted_in boolean not null, revision integer not null check(revision>0),
 evidence_version text not null check(evidence_version in('explicit-opt-in-v1','opt-out-v1','contact-changed-v1')),
 changed_at timestamptz not null default now(),
 primary key(client_id,branch,channel,purpose),
 foreign key(client_id,branch) references ell_aesthetics_private.crm_clients(id,branch),
 check(opted_in=(evidence_version='explicit-opt-in-v1'))
);
create table ell_aesthetics_private.crm_automation_queue (
 id uuid primary key default gen_random_uuid(), client_id uuid not null,
 branch text not null, template_key text not null, channel text not null, purpose text not null,
 consent_revision integer not null check(consent_revision>0), scheduled_for timestamptz not null,
 state text not null default 'queued' check(state in('queued','cancelled','suppressed')),
 created_at timestamptz not null default now(),
 foreign key(client_id,branch,channel,purpose) references ell_aesthetics_private.crm_channel_preferences(client_id,branch,channel,purpose),
 foreign key(branch,template_key,channel,purpose) references ell_aesthetics_private.crm_automation_settings(branch,template_key,channel,purpose),
 -- One planned message per client, channel, purpose and versioned template; reconsent cannot reset dedup.
 unique(client_id,branch,template_key,channel,purpose)
);
create index crm_automation_pending on ell_aesthetics_private.crm_automation_queue(branch,scheduled_for) where state='queued';
create table ell_aesthetics_private.crm_automation_events (
 id bigint generated always as identity primary key, branch text not null check(branch in('Multan','Karachi','Bahawalpur')),
 channel text not null check(channel in('email','whatsapp')), purpose text not null check(purpose in('followup','retention')),
 client_id uuid, queue_id uuid references ell_aesthetics_private.crm_automation_queue(id),
 template_key text, actor uuid, consent_revision integer,
 event text not null check(event in('opt_in','opt_out','contact_changed','enable','disable','queue','cancel','suppress')),
 created_at timestamptz not null default now(),
 foreign key(client_id,branch) references ell_aesthetics_private.crm_clients(id,branch)
);
create index crm_automation_events_branch on ell_aesthetics_private.crm_automation_events(branch,id desc);
alter table ell_aesthetics_private.crm_automation_roles enable row level security;
alter table ell_aesthetics_private.crm_automation_templates enable row level security;
alter table ell_aesthetics_private.crm_automation_settings enable row level security;
alter table ell_aesthetics_private.crm_channel_preferences enable row level security;
alter table ell_aesthetics_private.crm_automation_queue enable row level security;
alter table ell_aesthetics_private.crm_automation_events enable row level security;
revoke all on ell_aesthetics_private.crm_automation_roles,ell_aesthetics_private.crm_automation_templates,ell_aesthetics_private.crm_automation_settings,ell_aesthetics_private.crm_channel_preferences,ell_aesthetics_private.crm_automation_queue,ell_aesthetics_private.crm_automation_events from public,anon,authenticated,service_role,ellas_booking_mail;

create function ell_aesthetics_private.crm_automation_access(p_branch text,p_supervisor boolean default false)
 returns boolean language sql stable security invoker set search_path='' as $$
 select ell_aesthetics_private.crm_aal2() and exists(
 select 1 from ell_aesthetics_private.crm_staff_branches b
 join ell_aesthetics_private.crm_automation_roles a on a.staff_id=b.staff_id and a.branch=b.branch
 where b.staff_id=auth.uid() and b.branch=p_branch and b.access_role='operator' and (not p_supervisor or a.access_role='supervisor'))
 $$;
create function ell_aesthetics_private.crm_automation_lock(p_branch text) returns void
 language sql security invoker set search_path='' as $$
 select pg_advisory_xact_lock(619324,case p_branch when 'Multan' then 1 when 'Karachi' then 2 when 'Bahawalpur' then 3 end)
 $$;

-- Internal suppression records one audit event for each queued item atomically.
create function ell_aesthetics_private.crm_automation_suppress(p_branch text,p_channel text,p_purpose text,p_client uuid,p_template text)
 returns void language sql security invoker set search_path='' as $$
 with changed as (
 update ell_aesthetics_private.crm_automation_queue set state='suppressed'
 where state='queued' and branch=p_branch and channel=p_channel and purpose=p_purpose
 and (p_client is null or client_id=p_client) and (p_template is null or template_key=p_template)
 returning id,branch,channel,purpose,client_id,template_key,consent_revision
 )
 insert into ell_aesthetics_private.crm_automation_events(branch,channel,purpose,client_id,queue_id,template_key,actor,consent_revision,event)
 select branch,channel,purpose,client_id,id,template_key,auth.uid(),consent_revision,'suppress' from changed
 $$;

-- Opt-in must be explicitly attested per channel and purpose by a scoped automation staff member.
-- Any active branch operator may record an opt-out, even without an automation role or enabled settings.
create function ell_aesthetics_private.crm_automation_preference(p_branch text,p_client uuid,p_channel text,p_purpose text,p_expected integer,p_optin boolean,p_attestation boolean)
 returns boolean language plpgsql security definer set search_path='' as $$
 declare actor uuid:=auth.uid(); c ell_aesthetics_private.crm_clients%rowtype; old ell_aesthetics_private.crm_channel_preferences%rowtype; next_rev integer;
 begin
 if not ell_aesthetics_private.crm_aal2() or p_optin is null or p_expected is null or p_expected<0
 or p_channel is null or p_channel not in('email','whatsapp') or p_purpose is null or p_purpose not in('followup','retention')
 or not exists(select 1 from ell_aesthetics_private.crm_staff_branches where staff_id=actor and branch=p_branch and access_role='operator')
 or (p_optin and (p_attestation is distinct from true or not ell_aesthetics_private.crm_automation_access(p_branch))) then return false; end if;
 perform ell_aesthetics_private.crm_automation_lock(p_branch);
 select * into c from ell_aesthetics_private.crm_clients where id=p_client and branch=p_branch for update;
 if not found or (p_optin and ((p_channel='email' and c.email is null) or(p_channel='whatsapp' and c.phone is null))) then return false; end if;
 select * into old from ell_aesthetics_private.crm_channel_preferences where client_id=p_client and branch=p_branch and channel=p_channel and purpose=p_purpose for update;
 -- Revocation is monotonic and must never fail just because the consent view is stale.
 if p_optin and p_expected<>coalesce(old.revision,0) then return false; end if;
 if old.revision is not null and old.opted_in=p_optin then return true; end if;
 next_rev:=coalesce(old.revision,0)+1;
 insert into ell_aesthetics_private.crm_channel_preferences(client_id,branch,channel,purpose,opted_in,revision,evidence_version)
 values(p_client,p_branch,p_channel,p_purpose,p_optin,next_rev,case when p_optin then 'explicit-opt-in-v1' else 'opt-out-v1' end)
 on conflict(client_id,branch,channel,purpose) do update set opted_in=excluded.opted_in,revision=excluded.revision,evidence_version=excluded.evidence_version,changed_at=now();
 insert into ell_aesthetics_private.crm_automation_events(branch,channel,purpose,client_id,actor,consent_revision,event)
 values(p_branch,p_channel,p_purpose,p_client,actor,next_rev,case when p_optin then 'opt_in' else 'opt_out' end);
 if not p_optin then perform ell_aesthetics_private.crm_automation_suppress(p_branch,p_channel,p_purpose,p_client,null); end if;
 return true;
 end $$;

-- A changed destination invalidates previous consent; no contact strings are copied to the audit or queue.
create function ell_aesthetics_private.crm_automation_contact_changed() returns trigger
 language plpgsql security definer set search_path='' as $$
 declare r record;
 begin
 for r in update ell_aesthetics_private.crm_channel_preferences
 set opted_in=false,revision=revision+1,evidence_version='contact-changed-v1',changed_at=now()
 where client_id=new.id and branch=new.branch and opted_in and
 ((channel='email' and new.email is distinct from old.email) or(channel='whatsapp' and new.phone is distinct from old.phone))
 returning channel,purpose,revision loop
 insert into ell_aesthetics_private.crm_automation_events(branch,channel,purpose,client_id,actor,consent_revision,event)
 values(new.branch,r.channel,r.purpose,new.id,auth.uid(),r.revision,'contact_changed');
 perform ell_aesthetics_private.crm_automation_suppress(new.branch,r.channel,r.purpose,new.id,null);
 end loop;
 return new;
 end $$;
create trigger crm_automation_contact_changed after update of email,phone on ell_aesthetics_private.crm_clients
 for each row execute function ell_aesthetics_private.crm_automation_contact_changed();

-- Enabling means a supervisor approved the local template identifier and planning only.
-- Real provider template and content approvals are separate future deployment prerequisites.
create function ell_aesthetics_private.crm_automation_setting(p_branch text,p_template text,p_channel text,p_purpose text,p_enable boolean,p_attestation boolean)
 returns boolean language plpgsql security definer set search_path='' as $$
 declare actor uuid:=auth.uid(); previous boolean;
 begin
 if not ell_aesthetics_private.crm_automation_access(p_branch,true) or p_enable is null
 or (p_enable and p_attestation is distinct from true) or not exists(select 1 from ell_aesthetics_private.crm_automation_templates
 where template_key=p_template and channel=p_channel and purpose=p_purpose) then return false; end if;
 perform ell_aesthetics_private.crm_automation_lock(p_branch);
 select enabled into previous from ell_aesthetics_private.crm_automation_settings where branch=p_branch and template_key=p_template and channel=p_channel and purpose=p_purpose for update;
 if coalesce(previous,false)=p_enable then return true; end if;
 insert into ell_aesthetics_private.crm_automation_settings(branch,template_key,channel,purpose,enabled,approved_by,approved_at)
 values(p_branch,p_template,p_channel,p_purpose,p_enable,case when p_enable then actor end,case when p_enable then now() end)
 on conflict(branch,template_key,channel,purpose) do update set enabled=excluded.enabled,approved_by=excluded.approved_by,approved_at=excluded.approved_at;
 insert into ell_aesthetics_private.crm_automation_events(branch,channel,purpose,template_key,actor,event)
 values(p_branch,p_channel,p_purpose,p_template,actor,case when p_enable then 'enable' else 'disable' end);
 if not p_enable then perform ell_aesthetics_private.crm_automation_suppress(p_branch,p_channel,p_purpose,null,p_template); end if;
 return true;
 end $$;

create function ell_aesthetics_private.crm_automation_plan(p_branch text,p_client uuid,p_template text,p_channel text,p_purpose text,p_when timestamptz)
 returns boolean language plpgsql security definer set search_path='' as $$
 declare actor uuid:=auth.uid(); c ell_aesthetics_private.crm_clients%rowtype; pref ell_aesthetics_private.crm_channel_preferences%rowtype; q uuid;
 begin
 if not ell_aesthetics_private.crm_automation_access(p_branch) or p_when is null or p_when<now() or p_when>now()+interval '30 days' then return false; end if;
 perform ell_aesthetics_private.crm_automation_lock(p_branch);
 if not exists(select 1 from ell_aesthetics_private.crm_automation_settings where branch=p_branch and template_key=p_template and channel=p_channel and purpose=p_purpose and enabled and approved_at is not null) then return false; end if;
 select * into c from ell_aesthetics_private.crm_clients where id=p_client and branch=p_branch for update;
 if not found or(p_channel='email' and c.email is null) or(p_channel='whatsapp' and c.phone is null) then return false; end if;
 select * into pref from ell_aesthetics_private.crm_channel_preferences where client_id=p_client and branch=p_branch and channel=p_channel and purpose=p_purpose for update;
 if not found or not pref.opted_in then return false; end if;
 insert into ell_aesthetics_private.crm_automation_queue(client_id,branch,template_key,channel,purpose,consent_revision,scheduled_for)
 values(p_client,p_branch,p_template,p_channel,p_purpose,pref.revision,p_when)
 on conflict(client_id,branch,template_key,channel,purpose) do nothing returning id into q;
 if not found then return false; end if;
 insert into ell_aesthetics_private.crm_automation_events(branch,channel,purpose,client_id,queue_id,template_key,actor,consent_revision,event)
 values(p_branch,p_channel,p_purpose,p_client,q,p_template,actor,pref.revision,'queue');
 return true;
 end $$;

create function ell_aesthetics_private.crm_automation_cancel(p_branch text,p_id uuid)
 returns boolean language plpgsql security definer set search_path='' as $$
 declare q ell_aesthetics_private.crm_automation_queue%rowtype;
 begin
 if not ell_aesthetics_private.crm_automation_access(p_branch) then return false; end if;
 perform ell_aesthetics_private.crm_automation_lock(p_branch);
 update ell_aesthetics_private.crm_automation_queue set state='cancelled' where id=p_id and branch=p_branch and state='queued' returning * into q;
 if not found then return false; end if;
 insert into ell_aesthetics_private.crm_automation_events(branch,channel,purpose,client_id,queue_id,template_key,actor,consent_revision,event)
 values(q.branch,q.channel,q.purpose,q.client_id,q.id,q.template_key,auth.uid(),q.consent_revision,'cancel');
 return true;
 end $$;

-- Private bounded reporting only, not a work claim or dispatch API.
create function ell_aesthetics_private.crm_automation_list(p_branch text,p_client uuid default null)
 returns jsonb language sql stable security definer set search_path='' as $$
 select case when ell_aesthetics_private.crm_automation_access(p_branch) then jsonb_build_object(
 'settings',(select coalesce(jsonb_agg(to_jsonb(s)),'[]'::jsonb) from (select template_key,channel,purpose,enabled from ell_aesthetics_private.crm_automation_settings where branch=p_branch) s),
 'preferences',(select coalesce(jsonb_agg(to_jsonb(p)),'[]'::jsonb) from(select client_id,channel,purpose,opted_in,revision,evidence_version,changed_at from ell_aesthetics_private.crm_channel_preferences where branch=p_branch and client_id=p_client)p),
 'queue',(select coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) from(select id,client_id,template_key,channel,purpose,consent_revision,scheduled_for,state from ell_aesthetics_private.crm_automation_queue where branch=p_branch and (p_client is null or client_id=p_client) order by created_at desc limit 100)q),
 'events',(select coalesce(jsonb_agg(to_jsonb(e)),'[]'::jsonb) from(select id,client_id,queue_id,template_key,channel,purpose,event,actor,consent_revision,created_at from ell_aesthetics_private.crm_automation_events where branch=p_branch and (p_client is null or client_id=p_client) order by id desc limit 100)e)
 ) else null end
 $$;

create function public.crm_automation_preference(p_branch text,p_client uuid,p_channel text,p_purpose text,p_expected integer,p_optin boolean,p_attestation boolean) returns boolean language sql security invoker set search_path='' as $$select ell_aesthetics_private.crm_automation_preference(p_branch,p_client,p_channel,p_purpose,p_expected,p_optin,p_attestation)$$;
create function public.crm_automation_setting(p_branch text,p_template text,p_channel text,p_purpose text,p_enable boolean,p_attestation boolean) returns boolean language sql security invoker set search_path='' as $$select ell_aesthetics_private.crm_automation_setting(p_branch,p_template,p_channel,p_purpose,p_enable,p_attestation)$$;
create function public.crm_automation_plan(p_branch text,p_client uuid,p_template text,p_channel text,p_purpose text,p_when timestamptz) returns boolean language sql security invoker set search_path='' as $$select ell_aesthetics_private.crm_automation_plan(p_branch,p_client,p_template,p_channel,p_purpose,p_when)$$;
create function public.crm_automation_cancel(p_branch text,p_id uuid) returns boolean language sql security invoker set search_path='' as $$select ell_aesthetics_private.crm_automation_cancel(p_branch,p_id)$$;
create function public.crm_automation_list(p_branch text,p_client uuid default null) returns jsonb language sql stable security invoker set search_path='' as $$select ell_aesthetics_private.crm_automation_list(p_branch,p_client)$$;
revoke all on function ell_aesthetics_private.crm_automation_access(text,boolean),ell_aesthetics_private.crm_automation_lock(text),ell_aesthetics_private.crm_automation_suppress(text,text,text,uuid,text),ell_aesthetics_private.crm_automation_contact_changed(),
 ell_aesthetics_private.crm_automation_preference(text,uuid,text,text,integer,boolean,boolean),public.crm_automation_preference(text,uuid,text,text,integer,boolean,boolean),
 ell_aesthetics_private.crm_automation_setting(text,text,text,text,boolean,boolean),public.crm_automation_setting(text,text,text,text,boolean,boolean),
 ell_aesthetics_private.crm_automation_plan(text,uuid,text,text,text,timestamptz),public.crm_automation_plan(text,uuid,text,text,text,timestamptz),
 ell_aesthetics_private.crm_automation_cancel(text,uuid),public.crm_automation_cancel(text,uuid),ell_aesthetics_private.crm_automation_list(text,uuid),public.crm_automation_list(text,uuid)
 from public,anon,authenticated,service_role,ellas_booking_mail;
grant execute on function ell_aesthetics_private.crm_automation_preference(text,uuid,text,text,integer,boolean,boolean),public.crm_automation_preference(text,uuid,text,text,integer,boolean,boolean),
 ell_aesthetics_private.crm_automation_setting(text,text,text,text,boolean,boolean),public.crm_automation_setting(text,text,text,text,boolean,boolean),
 ell_aesthetics_private.crm_automation_plan(text,uuid,text,text,text,timestamptz),public.crm_automation_plan(text,uuid,text,text,text,timestamptz),
 ell_aesthetics_private.crm_automation_cancel(text,uuid),public.crm_automation_cancel(text,uuid),ell_aesthetics_private.crm_automation_list(text,uuid),public.crm_automation_list(text,uuid) to authenticated;
