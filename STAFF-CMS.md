# Staff CMS foundation
The CMS appears independently at /staff/content after the staff CRM MFA sign-in. The main dashboard must add a conditional navigation link to this URL when STAFF_CMS_ENABLED=1. A user also needs a CRM role to sign in via the staff route; that role never implies CMS access. CMS membership is separate, branch-scoped, and may be editor or publisher. Do not expose ell_aesthetics_private through PostgREST.

The versioned modules are branch notices, supplementary FAQ entries, and supplementary laser/HydraFacial consultation prompts. Each branch and module gets its own revision history, current draft, explicitly selected public revision, and audit history. No existing clinical copy or canonical FAQ is replaced. The only editable content is selection of code-reviewed templates; pricing, arbitrary text, HTML, patient images, clinical promises, and external links cannot be stored. Arbitrary page editing, media upload, editorial approvals by independent users, and doctor profile editing are deliberately out of scope until governance and content validation are designed.

## Deployment prerequisites (not enabled by this work)
- Review the migration and apply only to an approved project after a migration dry-run. Retain the CRM auth fixture for local tests.
- Confirm the Data API only exposes public schema, verify authenticated AAL2 and live auth.sessions, and verify no unintended grants.
- Provision approved staff separately in CRM and cms_staff through a trusted administrator, not public signup. No credentials or real users are in code. An editor can save a draft; a publisher can save, publish and withdraw.
- Set STAFF_CRM_ENABLED=1 and configure STAFF_SUPABASE_URL, STAFF_SUPABASE_PUBLISHABLE_KEY, STAFF_SITE_ORIGIN. Set STAFF_CMS_ENABLED=1 for staff access. Public page rendering requires CMS_PUBLIC_ENABLED=1 as well. All flags default off. The published RPC returns only explicitly published branch, section, and template IDs, never revisions, staff or audit.
- Test staff sign-in and MFA in staging; verify cross-branch denial, stale versions and publication/withdraw flows; check public pages and anonymous RPC via real Supabase before enabling.
- Public notices are fetched client-side and omitted on failure; the original site remains the code-backed default. No sitemap changes, new indexed pages, or patient data.
- Withdraw removes the public version without deleting historical content. To restore an old template, save it as a new draft and publish after review.
