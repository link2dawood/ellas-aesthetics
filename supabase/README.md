# Ella’s Aesthetics database

SQL under `supabase/migrations/` is the source of truth for this app's database
objects. The baseline creates the booking intake, row-level security, indexes,
and a private notification queue. It includes no customer records or secrets.

## Set up a replacement project

1. Create a fresh Supabase project and keep the website's booking integration
   disabled during the move.
2. Install and authenticate the [Supabase CLI](https://supabase.com/docs/reference/cli/introduction).
   From the repository root, run `supabase link --project-ref YOUR_NEW_PROJECT_REF`.
3. Verify that the CLI is linked to the intended **new** database. Use
   `supabase db push --dry-run`, then `supabase db push` if the planned changes
   match the files. Confirm with `supabase migration list --linked` (use `--remote`
   instead of `--linked` on CLI versions that require it).
4. Verify that row-level security is on and that the anonymous and signed-in
   client roles cannot read or write bookings. Run a dummy booking in staging;
   do not move customer records with the schema.
5. When the app is ready to switch, replace the Supabase project URL and
   server-only secret in the deployment settings, not in Git. Keep the site on
   its current booking flow until access, abuse protection, retention, and
   notifications are tested.

## Existing project

The baseline, scheduling guardrails, and dormant mail delivery migrations were
applied and verified in the current project's SQL editor. At verification, the
booking and notification tables were empty, anonymous reads/claims were denied,
and the email worker role had no login. The CLI migration history table was not
present before these changes. Before using the CLI on that project, confirm its
actual schema matches these migrations and inspect migration history. If these
versions are missing only from the history, mark `20261220132633`,
`20261222190704`, and `20261222190824` as applied individually using
[`supabase migration repair`](https://supabase.com/docs/reference/cli/supabase-migration-repair)
with `--status applied` and the explicit remote target. Do not rerun applied migrations against existing tables and do not reset the database.

For future changes, create a new file with `supabase migration new <name>`,
test it in staging, and commit it alongside the related app changes. Treat an
applied migration as immutable.

For staged appointment mail, see [the SMTP setup checklist](booking-email.md) and [the non-secret configuration example](booking-email.env.example).

## Staged booking integration

The website POST `/api/booking` is fail-closed by default. It accepts minimal contact data,
branch, and (submitted requests only) the selected service and scheduling preferences.
It ignores free-text notes. Explicit consent and a deliberate button press are required.
The current WhatsApp route remains usable when online booking is not configured.

Apply the two new migrations to a separate staging project first. Verify the private
rate limiter is active, no anonymous or authenticated role can read records, and the
worker role has only the narrow private function grants. Schedule the administrator-only
`ell_aesthetics_private.purge_booking_ephemera()` every 15 minutes using Supabase Cron
before setting `BOOKING_DRAFTS_ENABLED=1`. The purge removes expired explicit contact drafts
and stale abuse-limit keys. Avoid storing customer details in logs. Confirm retention for
submitted appointment records with the clinic before enabling production.

Set the deployment's server-only configuration using `booking.env.example`. Generate
random rate secret in secret settings; never share keys in chat, public code, or browser JS.
Use the dedicated project secret only on the server. Use a dummy record in staging and
verify draft versus submitted state and cleanup. Keep storage and notifications disabled
until the migration, staging delivery, and recipient/access checks have passed.
