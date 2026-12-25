'use strict';
// Code-only, reviewed incremental migration transaction. Does not access or modify any DB.
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const root=path.join(__dirname,'..','supabase','migrations');
const baseline=['20261225155835_branch_scoped_staff_crm.sql','20261225160532_clinic_content_cms.sql','20261225160702_crm_dashboard_clients_reporting.sql','20261225160934_crm_phase1_doctors_followup.sql','20261225161057_crm_clinical_private.sql','20261225161500_crm_billing_ledger.sql'];
const pending=['20261225163133_crm_shared_identity_leads.sql','20261225163727_crm_doctor_calendar.sql','20261225164400_crm_manual_appointments.sql','20261225164420_crm_clinical_lifecycle.sql','20261225164500_crm_branch_pricing_packages.sql','20261225170000_crm_consent_automation.sql','20261225170100_crm_branch_inventory.sql'];
const names=fs.readdirSync(root).filter(f=>/^\d{14}_[a-z0-9_]+\.sql$/.test(f)&&f.slice(0,14)>='20261225155835').sort();
if(JSON.stringify(names)!==JSON.stringify([...baseline,...pending]))throw Error('Unexpected migration set; review exact pending versions before rendering');
const read=name=>{const b=fs.readFileSync(path.join(root,name));return {name,version:name.slice(0,14),sql:b.toString('utf8'),hash:createHash('sha256').update(b).digest('hex')};};
const expected=baseline.map(read),next=pending.map(read);
function out(s){process.stdout.write(s+'\n');}
out(String.raw`-- Incremental installation only, existing six versions must match exact hashes.
begin;
select pg_advisory_xact_lock(94287325);
do $preflight$
declare t record; nonempty boolean;
begin
 if to_regclass('ell_aesthetics_private.crm_applied_migrations') is null then
 raise exception 'Initial ledger missing'; end if;
 if (select count(*) from ell_aesthetics_private.crm_applied_migrations)<>6 then
 raise exception 'Unexpected ledger length; do not rerun or skip migrations'; end if;
`);
for(const f of expected) out(" if not exists(select 1 from ell_aesthetics_private.crm_applied_migrations where version='"+f.version+"' and filename='"+f.name+"' and sha256='"+f.hash+"') then raise exception 'Baseline ledger mismatch "+f.version+"'; end if;");
out(String.raw`
 if to_regclass('ell_aesthetics_private.crm_patients') is not null or to_regclass('ell_aesthetics_private.crm_doctor_windows') is not null then
 raise exception 'Pending schema already exists'; end if;
 if exists(select 1 from public.booking_intake) or exists(select 1 from ell_aesthetics_private.booking_ops)
 or exists(select 1 from ell_aesthetics_private.crm_admins) or exists(select 1 from ell_aesthetics_private.crm_staff_branches)
 or exists(select 1 from ell_aesthetics_private.cms_staff) or exists(select 1 from ell_aesthetics_private.crm_clinicians)
 or exists(select 1 from ell_aesthetics_private.crm_billing_roles) or exists(select 1 from ell_aesthetics_private.crm_clients)
 or exists(select 1 from ell_aesthetics_private.crm_slots) or exists(select 1 from ell_aesthetics_private.crm_doctors)
 or exists(select 1 from ell_aesthetics_private.crm_medical_profiles) or exists(select 1 from ell_aesthetics_private.crm_treatment_sessions)
 or exists(select 1 from ell_aesthetics_private.crm_invoices) or exists(select 1 from ell_aesthetics_private.crm_payments)
 then raise exception 'Unexpected live staff or patient data; stop and review'; end if;
 if (select count(*) from ell_aesthetics_private.crm_services)<>9 or
 (select count(*) from ell_aesthetics_private.crm_service_categories)<>4 then raise exception 'Unexpected catalog seeds'; end if;
 for t in select n.nspname,c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace
 where n.nspname='ell_aesthetics_private' and c.relkind='r' and (c.relname like 'crm_%' or c.relname like 'cms_%')
 and c.relname not in('crm_applied_migrations','crm_services','crm_service_categories','crm_expense_categories','cms_heads')
 loop execute format('select exists(select 1 from %I.%I)',t.nspname,t.relname) into nonempty;
 if nonempty then raise exception 'Unexpected nonempty table %',t.relname; end if; end loop;
 if has_table_privilege('anon','public.booking_intake','SELECT') or has_table_privilege('authenticated','public.booking_intake','SELECT') then raise exception 'Booking table access unexpectedly broad'; end if;
end; $preflight$;

-- Write-once application history: ordinary UPDATE/DELETE/TRUNCATE denied even to SQL admin.
-- The trusted schema owner can administratively change DDL, so this is not a tamper-proof external log.
create function ell_aesthetics_private.crm_applied_migrations_immutable() returns trigger
language plpgsql security invoker set search_path='' as $$
begin raise exception 'Applied migration records are append-only'; end; $$;
revoke all on function ell_aesthetics_private.crm_applied_migrations_immutable() from public,anon,authenticated,service_role,ellas_booking_mail;
create trigger crm_applied_migrations_immutable before update or delete or truncate on ell_aesthetics_private.crm_applied_migrations
for each statement execute function ell_aesthetics_private.crm_applied_migrations_immutable();
`);
for(const f of next){
 if(/^\s*(begin|commit|rollback)\s*;/im.test(f.sql))throw Error('Unexpected top-level transaction statement: '+f.name);
 out('\n-- '+f.name+' sha256='+f.hash+'\n'+f.sql+'\ninsert into ell_aesthetics_private.crm_applied_migrations(version,filename,sha256) values (\''+f.version+'\',\''+f.name+'\',\''+f.hash+'\');');
}
out(String.raw`
do $verify$
declare t record; nonempty boolean;
begin
 if (select count(*) from ell_aesthetics_private.crm_applied_migrations)<>13 then raise exception 'Unexpected postflight ledger length'; end if;
 if exists(select 1 from ell_aesthetics_private.crm_patients)
 or exists(select 1 from ell_aesthetics_private.crm_patient_links)
 or exists(select 1 from ell_aesthetics_private.crm_identity_coordinators)
 or exists(select 1 from ell_aesthetics_private.crm_identity_events)
 or exists(select 1 from ell_aesthetics_private.crm_leads)
 or exists(select 1 from ell_aesthetics_private.crm_lead_events)
 or exists(select 1 from ell_aesthetics_private.crm_doctor_windows)
 or exists(select 1 from ell_aesthetics_private.crm_doctor_appointments)
 or exists(select 1 from ell_aesthetics_private.crm_calendar_events)
 or exists(select 1 from ell_aesthetics_private.crm_reminder_settings)
 or exists(select 1 from ell_aesthetics_private.crm_reminder_queue)
 or exists(select 1 from ell_aesthetics_private.crm_admins)
 or exists(select 1 from ell_aesthetics_private.crm_clients)
 or exists(select 1 from public.booking_intake)
 then raise exception 'New workflow tables must remain empty'; end if;
 if (select count(*) from ell_aesthetics_private.crm_services)<>9
 or (select count(*) from ell_aesthetics_private.crm_service_categories)<>4
 or (select count(*) from ell_aesthetics_private.crm_expense_categories)<>7
 or (select count(*) from ell_aesthetics_private.cms_heads)<>9
 or (select count(*) from ell_aesthetics_private.crm_automation_templates)<>4
 then raise exception 'Unexpected catalog seed counts'; end if;
 for t in select n.nspname,c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace
 where n.nspname='ell_aesthetics_private' and c.relkind='r' and (c.relname like 'crm_%' or c.relname like 'cms_%')
 and c.relname not in('crm_applied_migrations','crm_services','crm_service_categories','crm_expense_categories','cms_heads','crm_automation_templates')
 loop execute format('select exists(select 1 from %I.%I)',t.nspname,t.relname) into nonempty;
 if nonempty then raise exception 'Unexpected postflight data in %',t.relname; end if; end loop;
 if (select count(*) from pg_constraint where conname in ('crm_doctor_window_no_overlap','crm_doctor_appointment_no_overlap','crm_branch_slot_no_overlap') and contype='x' and convalidated)<>3 then raise exception 'Missing validated exclusion constraints'; end if;
 if exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
 where n.nspname='ell_aesthetics_private' and c.relkind='r' and (c.relname like 'crm_%' or c.relname like 'cms_%')
 and (not c.relrowsecurity or has_table_privilege('anon',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE')
 or has_table_privilege('authenticated',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE')
 or has_table_privilege('service_role',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE')))
 then raise exception 'Unexpected direct private table access'; end if;
 if exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public'
 and (p.proname like 'crm_%' or p.proname like 'clinical_%' or p.proname in ('cms_list','cms_change'))
 and has_function_privilege('anon',p.oid,'EXECUTE')) then raise exception 'Anonymous private RPC access'; end if;
end; $verify$;
commit;
select version,filename,sha256 from ell_aesthetics_private.crm_applied_migrations order by version;
`);
