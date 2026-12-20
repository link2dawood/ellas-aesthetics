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

The initial schema was applied and checked in the current project's SQL editor.
Before using the CLI on that project, confirm the existing schema matches the
baseline and check its migration history. If the baseline is missing only from
the history, mark `20261220132633` as applied using
[`supabase migration repair`](https://supabase.com/docs/reference/cli/supabase-migration-repair)
with `--status applied` and the explicit remote target. Do not rerun the
baseline against existing tables and do not reset the database.

For future changes, create a new file with `supabase migration new <name>`,
test it in staging, and commit it alongside the related app changes. Treat an
applied migration as immutable.

For staged appointment mail, see [the SMTP setup checklist](booking-email.md) and [the non-secret configuration example](booking-email.env.example).
