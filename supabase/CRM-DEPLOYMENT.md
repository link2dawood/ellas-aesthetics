# CRM migration deployment (operator checklist)
Do not enable STAFF_CRM_ENABLED, STAFF_CMS_ENABLED, STAFF_CLINICAL_ENABLED, STAFF_BILLING_ENABLED, public content flags or grant any staff access at this stage. Keep booking/draft/email flags unchanged. Use only the approved Supabase project and no live customer rows in tooling.

## Preflight (read-only)
If history exists, read only versions (no SQL body):
    select to_regclass('supabase_migrations.schema_migrations');
    select version from supabase_migrations.schema_migrations order by version;

Baseline migration files: 20261220132633, 20261222190704, 20261222190824, 20261222204841, 20261224154250. Prior live manual SQL may not have migration-history entries. Verify actual catalog first; never rerun old files just because history is missing. Root must reconcile migration history through the approved Supabase procedure; don't fabricate history entries.

    select to_regclass('public.booking_intake'),to_regclass('ell_aesthetics_private.booking_ops'),
      to_regclass('ell_aesthetics_private.booking_email_outbox'),to_regclass('auth.sessions'),
      to_regprocedure('auth.uid()'),to_regprocedure('auth.jwt()'),
      to_regclass('ell_aesthetics_private.crm_staff_branches'),to_regclass('ell_aesthetics_private.crm_admins'),
      to_regclass('ell_aesthetics_private.cms_heads'),to_regclass('ell_aesthetics_private.crm_doctors');
    select rolname,rolcanlogin,rolbypassrls from pg_roles where rolname in ('anon','authenticated','ellas_booking_mail');
    select n.nspname,c.relname,c.relrowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace
      where n.nspname in ('ell_aesthetics_private','public') and c.relname in ('booking_intake','booking_ops','booking_email_outbox');
    select has_table_privilege('anon','public.booking_intake','SELECT') as anon_read,
      has_table_privilege('authenticated','public.booking_intake','SELECT') as auth_read;
    select count(*) as existing_submitted_count from public.booking_intake where state='submitted';

Only aggregate counts, no actual patient fields. If there are existing submissions, owner must explicitly understand the migration backfills one private client per submitted booking; stop if the expected empty state changed. Check Supabase Data API settings: ell_aesthetics_private must not be an exposed schema. Public booking API remains unchanged.

## Atomic apply
Only after integrated tests and root review, use the exact checked-in SQL from the reviewed commit in lexical order. One SQL editor transaction: BEGIN; paste entire pending files in order, append checks, COMMIT. Any error aborts the transaction; do not execute later statements or rerun blindly. Do not insert admin accounts, branch assignments, or patient/test records. Core ordered changes:
1. 20261225155835_branch_scoped_staff_crm.sql
2. 20261225160532_clinic_content_cms.sql
3. 20261225160702_crm_dashboard_clients_reporting.sql
4. 20261225160934_crm_phase1_doctors_followup.sql
5. Later reviewed clinical and billing migrations, ascending version order.

## Verify before commit
    select count(*) from ell_aesthetics_private.crm_admins;
    select count(*) from ell_aesthetics_private.crm_staff_branches;
    select count(*) from ell_aesthetics_private.crm_doctors;
    select count(*) from ell_aesthetics_private.cms_staff;
    select count(*) from ell_aesthetics_private.crm_services;
    select count(*) from ell_aesthetics_private.crm_service_categories;
    select count(*) from ell_aesthetics_private.crm_clients;
    select count(*) from ell_aesthetics_private.crm_slots;
    select n.nspname,c.relname,c.relrowsecurity,
      has_table_privilege('anon',c.oid,'SELECT') anon_can_read,
      has_table_privilege('authenticated',c.oid,'SELECT') auth_can_read
      from pg_class c join pg_namespace n on n.oid=c.relnamespace
      where n.nspname='ell_aesthetics_private' and c.relkind='r'
      and (c.relname like 'crm_%' or c.relname like 'cms_%');
    select has_function_privilege('anon','public.crm_list()','EXECUTE') anon_crm,
      has_function_privilege('authenticated','public.crm_list()','EXECUTE') auth_crm,
      has_function_privilege('anon','public.cms_published()','EXECUTE') anon_published_content,
      has_function_privilege('anon','public.cms_list()','EXECUTE') anon_private_cms;

Expected initial identities/memberships/roster/slots/clients = zero if no submissions, services = 9, categories = 4; all CRM/CMS private tables RLS true and no direct public/authenticated reads. Only published content API is public; without approved published revisions it returns []. No real grants.

## Recovery
Before commit any failed check: ROLLBACK, inspect exact failing statement; do not create exceptions to security grants. After commit: keep all feature flags off and no staff identities active while diagnosing. Do not DROP private data after use; use a forward-reviewed migration or backed-up project recovery. Schema migrations are additive; public booking intake remains existing and no email triggers are added beyond original behavior. Follow actual migration history reconciliation procedure; no manual fabrication. Deployment does not constitute staff provisioning or enabling customer-facing workflow. Stage complete authenticated real Supabase MFA, logout/revocation, two simultaneous slot assignments, read-only/branch-denied checks using synthetic accounts and records before launch.

## Reviewed pending-version bundle and private history
For initial installation after the verified manual baseline, run node scripts/render-crm-migration-bundle.cjs > /tmp/ellas-reviewed-crm-migrations.sql from the reviewed checkout. The renderer allows exactly six known pending files; it emits one atomic SQL transaction and SHA256 of each exact migration source, plus explicit checks for zero staff, clinical and billing records, expected seeds and restricted RLS/grants. It creates only a private crm_applied_migrations table and writes the six genuinely applied pending versions after their DDL. It does not claim historical manual migrations were applied via this mechanism or alter Supabase's own history. The root operator may paste the checked artifact into SQL editor once after explicit approval and completed preflight; use SHA256 to verify the artifact. Re-running deliberately fails before changes. The two remaining reviewed files are 20261225161057_crm_clinical_private.sql and 20261225161500_crm_billing_ledger.sql. No feature flags are enabled by the SQL. Initial clinical photos and billing rows must remain empty; only the seeded service and expense category catalogs are populated. After commit, read only version/filename/hash and aggregate privilege/row checks, not patient records.
