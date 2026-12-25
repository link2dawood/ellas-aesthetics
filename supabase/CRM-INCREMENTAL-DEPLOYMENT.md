# Seven-version backend-only incremental release
This is a separate initial-schema extension based on 970f235. No frontend, publication, real staff or patient records, outbound mail or public booking activation are included. The six previously deployed files and their rendered SQL are byte-identical. Do not rerun the initial bundle.

Pending order:
- 20261225163133_crm_shared_identity_leads.sql
- 20261225163727_crm_doctor_calendar.sql
- 20261225164400_crm_manual_appointments.sql
- 20261225164420_crm_clinical_lifecycle.sql
- 20261225164500_crm_branch_pricing_packages.sql
- 20261225170000_crm_consent_automation.sql
- 20261225170100_crm_branch_inventory.sql

Run node scripts/render-crm-incremental-bundle.cjs > reviewed-increment.sql from the reviewed checkout; compare SHA256 before applying. The renderer only permits exactly the six prior and seven pending versions. It checks prior ledger rows and exact file hashes, empty staff/patient/business tables and restricted baseline reads; takes a global transaction lock; creates a ledger trigger forbidding ordinary update, delete and truncate; and applies the seven versions in one transaction. Postflight guards all private CRM/CMS table RLS and direct read/write grants, anonymous RPC grants, three validated doctor/slot exclusion constraints, expected seed counts (9 services, 4 service categories, 7 expense categories, 9 CMS heads, 4 automation templates), and zero other data. The owner can still administer DDL; the ledger is not an external tamper-proof history.

Use the approved SQL editor only after read-only live preflight and owner approval. Any failed statement aborts the transaction. Roll back if failed and do not retry until the cause is understood. No owner, role, staff, clinician, patient, package, pricing, invoice, stock, supplier or notification records are created. No new feature flags or provider configuration. Verify 13 ledger entries including exact hashes, RLS, no broad grants and empty sensitive tables after commit. Do not modify Supabase's internal version ledger or fabricate historical migrations. The new calendar requires btree_gist; check extension available and no preexisting overlapping slots first. No real separate-connection concurrency verified.

Manual appointments are private staff-originated requests linked to a consented same-branch client or converted lead. They never fabricate public intake or invoke email outbox. Existing and staff-originated appointments share the same branch slot and doctor exclusion constraints, with mutually exclusive online/manual identifiers, atomic rebooking and reference-only reminder planning. Before frontend activation, any booking/availability UI must handle manual request IDs as occupied slots and use the manual RPCs instead of old online-only routes. Existing app flags remain off.

Focused tests use synthetic data only. Run node --test --test-concurrency=2 tests/crm-incremental-migration.test.cjs tests/crm-migration-bundle.test.cjs tests/crm-phase2.test.cjs tests/crm-doctor-calendar.test.cjs tests/crm-manual-appointments.test.cjs tests/clinical-lifecycle.test.cjs tests/crm-pricing-packages.test.cjs tests/crm-automation.test.cjs tests/crm-inventory.test.cjs.
