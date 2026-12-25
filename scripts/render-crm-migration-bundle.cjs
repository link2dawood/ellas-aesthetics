'use strict';
// Render only reviewed migration source into a single transaction. Never contacts a database.
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const root=path.join(__dirname,'..','supabase','migrations');
const names=fs.readdirSync(root).filter(f=>/^\d{14}_[a-z0-9_]+\.sql$/.test(f)&&f.slice(0,14)>='20261225155835'&&f.slice(0,14)<='20261225161500').sort();
const known=['20261225155835_branch_scoped_staff_crm.sql','20261225160532_clinic_content_cms.sql','20261225160702_crm_dashboard_clients_reporting.sql','20261225160934_crm_phase1_doctors_followup.sql','20261225161057_crm_clinical_private.sql','20261225161500_crm_billing_ledger.sql'];
if (JSON.stringify(names)!==JSON.stringify(known)) throw Error('Pending migration list differs from reviewed deployment set');
if(new Set(names.map(f=>f.slice(0,14))).size!==names.length) throw Error('Duplicate migration version');
function output(s) { process.stdout.write(s+'\n'); }
output(String.raw`-- Reviewed CRM deployment: pending versions only; no historical ledger fabrication.
begin;
select pg_advisory_xact_lock(94287325);
do $preflight$
begin
 if to_regclass('public.booking_intake') is null or to_regclass('ell_aesthetics_private.booking_ops') is null
    or to_regclass('ell_aesthetics_private.booking_email_outbox') is null or to_regclass('auth.sessions') is null
    or to_regprocedure('auth.uid()') is null or to_regprocedure('auth.jwt()') is null then
  raise exception 'CRM preflight: required prior schema missing'; end if;
 if to_regclass('ell_aesthetics_private.crm_staff_branches') is not null
    or to_regclass('ell_aesthetics_private.cms_heads') is not null
    or to_regclass('ell_aesthetics_private.crm_admins') is not null then
  raise exception 'CRM preflight: schema already exists; do not rerun'; end if;
 if exists(select 1 from public.booking_intake) or exists(select 1 from ell_aesthetics_private.booking_ops) then
  raise exception 'CRM preflight: data appeared; review backfill and consent before deployment'; end if;
 if has_table_privilege('anon','public.booking_intake','SELECT') or has_table_privilege('authenticated','public.booking_intake','SELECT') then
  raise exception 'CRM preflight: booking access grants unexpectedly broad'; end if;
end; $preflight$;
create table if not exists ell_aesthetics_private.crm_applied_migrations (
 version text primary key check(version ~ '^[0-9]{14}$'),
 filename text not null,
 sha256 text not null check(sha256 ~ '^[0-9a-f]{64}$'),
 applied_at timestamptz not null default now()
);
alter table ell_aesthetics_private.crm_applied_migrations enable row level security;
revoke all on ell_aesthetics_private.crm_applied_migrations from public,anon,authenticated,service_role,ellas_booking_mail;
`);
for(const name of names) {
 const b=fs.readFileSync(path.join(root,name)),sql=b.toString('utf8'),hash=createHash('sha256').update(b).digest('hex');
 // Prevent ambiguous nested top-level transaction control; migration source is trusted reviewed repo content.
 if(/^\s*(begin|commit|rollback)\s*;/im.test(sql)) throw Error('Review transaction statement in '+name);
 output('\n-- '+name+' sha256='+hash+'\n'+sql+'\ninsert into ell_aesthetics_private.crm_applied_migrations(version,filename,sha256) values (\''+name.slice(0,14)+'\',\''+name+'\',\''+hash+'\');');
}
output(String.raw`
do $verify$
begin
 if exists(select 1 from ell_aesthetics_private.crm_admins)
 or exists(select 1 from ell_aesthetics_private.crm_staff_branches)
 or exists(select 1 from ell_aesthetics_private.crm_doctors)
 or exists(select 1 from ell_aesthetics_private.cms_staff)
 or exists(select 1 from ell_aesthetics_private.crm_clients)
 or exists(select 1 from ell_aesthetics_private.crm_slots)
 or exists(select 1 from ell_aesthetics_private.crm_clinicians)
 or exists(select 1 from ell_aesthetics_private.crm_clinical_assignments)
 or exists(select 1 from ell_aesthetics_private.crm_clinical_consents)
 or exists(select 1 from ell_aesthetics_private.crm_medical_profiles)
 or exists(select 1 from ell_aesthetics_private.crm_treatment_plans)
 or exists(select 1 from ell_aesthetics_private.crm_treatment_sessions)
 or exists(select 1 from ell_aesthetics_private.crm_clinical_photos)
 or exists(select 1 from ell_aesthetics_private.crm_billing_roles)
 or exists(select 1 from ell_aesthetics_private.crm_invoices)
 or exists(select 1 from ell_aesthetics_private.crm_payments)
 or exists(select 1 from ell_aesthetics_private.crm_expenses)
 or (select count(*) from ell_aesthetics_private.crm_applied_migrations)<>6
 or (select count(*) from ell_aesthetics_private.crm_services)<>9
 or (select count(*) from ell_aesthetics_private.crm_service_categories)<>4
 then raise exception 'CRM postflight: initial row counts unexpected'; end if;
 if exists (
 select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
 where n.nspname='ell_aesthetics_private' and c.relkind='r'
 and (c.relname like 'crm_%' or c.relname like 'cms_%')
 and (not c.relrowsecurity or has_table_privilege('anon',c.oid,'SELECT') or has_table_privilege('authenticated',c.oid,'SELECT')
 or has_table_privilege('anon',c.oid,'INSERT') or has_table_privilege('authenticated',c.oid,'INSERT')
 or has_table_privilege('anon',c.oid,'UPDATE') or has_table_privilege('authenticated',c.oid,'UPDATE')
 or has_table_privilege('anon',c.oid,'DELETE') or has_table_privilege('authenticated',c.oid,'DELETE'))
 ) then raise exception 'CRM postflight: private table access unexpectedly broad'; end if;
 if has_function_privilege('anon','public.crm_list()','EXECUTE')
 or not has_function_privilege('authenticated','public.crm_list()','EXECUTE')
 or has_function_privilege('anon','public.cms_list()','EXECUTE')
 or has_function_privilege('anon','public.clinical_directory()','EXECUTE')
 or has_function_privilege('anon','public.crm_billing_branches()','EXECUTE')
 or has_table_privilege('service_role','ell_aesthetics_private.crm_applied_migrations','SELECT')
 or has_table_privilege('service_role','ell_aesthetics_private.crm_applied_migrations','INSERT')
 or has_table_privilege('service_role','ell_aesthetics_private.crm_applied_migrations','UPDATE')
 or has_table_privilege('service_role','ell_aesthetics_private.crm_applied_migrations','DELETE')
 or not has_function_privilege('anon','public.cms_published()','EXECUTE')
 then raise exception 'CRM postflight: unexpected function grants'; end if;
end; $verify$;
commit;
select version,filename,sha256 from ell_aesthetics_private.crm_applied_migrations order by version;
`);
