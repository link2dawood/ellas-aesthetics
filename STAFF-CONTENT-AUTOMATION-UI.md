# Private content and communication planning UI

Requires the shared staff shell and existing authorized MFA session. Both modules are separately disabled by default: STAFF_CMS_ENABLED=1 or STAFF_AUTOMATION_ENABLED=1, plus STAFF_CRM_ENABLED=1, server-only STAFF_SUPABASE_URL, STAFF_SUPABASE_PUBLISHABLE_KEY and STAFF_SITE_ORIGIN. Enable only after staging validation and authorized staff provisioning.

Content CMS: reviewed structured templates, independent branch/module draft and public revision, preview and audit. Publication commits the approved revision; public website rendering is intentionally not included in this private dashboard change. No arbitrary copy, pricing, patient images, HTML or clinical claims.

Automation: per-branch template approval, reference-only queue, client reference lookup, channel/purpose-specific consent, opt-out, cancel, and audit. Current revision is visible for selected client and opt-in requires explicit attestation. The database enforces active MFA session, role, branch, approval, consent, deduplication and immutable audit. The UI has no dispatch action, provider connection, message payload or credentials. Scheduling is UTC, bounded to 30 days. An approved template enables planning only, not actual sending.

No new migrations, grants, patient records, credentials, flag changes or outbound messages. Test the actual staff session in isolated staging with synthetic identities; production access and feature flags remain separately gated.
