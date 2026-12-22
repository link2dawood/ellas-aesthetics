# Appointment email setup

Keep appointment sending and the new public booking intake disabled for the
frontend demo. The existing site booking path is unchanged.

- **Supabase** is the booking source. A successful submission adds one opaque
  booking reference to the private outbox; draft saves do not add an entry.
  Supabase Auth's SMTP settings are for sign-in/account emails, not bookings.
- **cPanel** is the proposed delivery service. The clinic's verified secure
  SMTP endpoint is `mail.ellasaesthetics.pk:465` with implicit TLS. Use a
  dedicated clinic sender, authenticated as the full mailbox address. Store its
  password only in the server-side worker's secret settings. Do not reset the
  CEO mailbox to set this up, and do not place passwords in source or chat.
- **Cloudflare** hosts the email DNS. Keep the mail host DNS-only and keep the
  current MX, SPF, DKIM, and DMARC records. Verify message authentication and
  inbox delivery using a staging send before changing DNS or enabling production.
- **Delivery:** after confirming a booking was saved, send a customer receipt
  to the supplied, validated email and separate notices to the CEO and
  explicitly approved admin mailboxes. Do not expose admin addresses to
  customers. Admin notices should carry only a reference and an authorized
  dashboard link, not treatment, notes, or other customer details.
- **Before enabling:** agree the recipient list and message drafts, verify SMTP
  from the chosen server runtime, and stage-test customer and admin delivery.
  Implement a private worker with durable claims, per-recipient deduplication
  and limited retries. Do not send from a public route or send on draft saves.
  A receipt for a request should not promise that a slot was confirmed.
  Enable live sending only after the booking privacy, retention, access and
  rate-limit checks are complete.

See [cPanel's mail-client settings](https://docs.cpanel.net/cpanel/email/set-up-mail-client/)
and [Supabase Auth's SMTP documentation](https://supabase.com/docs/guides/auth/auth-smtp).

## Worker implementation (disabled by default)

`node scripts/booking-email-worker.cjs` is a stand-alone server job, not a public route.
Apply the migration in staging, provision only the restricted `ellas_booking_mail` role
using a private credential, and set the TLS certificate and SMTP credentials in the job's
secret settings. The role is created NOLOGIN until explicitly provisioned. The worker
claims one request at a time and sends separate reference-only messages. A delivery
with unknown SMTP outcome goes to manual review; it is not retried blindly. Stuck claims
must be checked before any manual retry. Run a staging account and dummy data first,
confirm the actual approved admin role addresses and sender, then schedule the worker.

## HTTPS bridge for cPanel hosts with blocked PostgreSQL egress

1. Leave the website and worker disabled. Apply the new nonce migration to a confirmed staging project. Provision only the existing limited `ellas_booking_mail` DB role using secure controls, with a dedicated credential. Database URI and CA belong in Edge Function secrets, not cPanel or Git.
2. In staging Edge Function secrets, set `BOOKING_BRIDGE_DB_URL` (limited role URI), `BOOKING_BRIDGE_DB_CA` (verified Supabase DB certificate), and `BOOKING_BRIDGE_HMAC_SECRET` (32 independently generated random bytes encoded as 64 lowercase hex digits). No Supabase service role key is used by mail dispatch. Deploy only `booking-mail-bridge`. This function intentionally does not use the gateway JWT: all operations require a signed POST; signatures expire after 60 seconds and each nonce is recorded in the same transaction as its operation. Do not enable Edge request/body logs.
3. In the private cPanel worker directory, install/update `booking-email-worker.cjs` and `booking-mail-https-client.cjs` together. Set `BOOKING_BRIDGE_URL=https://<project-ref>.supabase.co/functions/v1/booking-mail-bridge` and the same `BOOKING_BRIDGE_HMAC_SECRET` in the owner-only env file. Do not put the DB credential or CA in this cPanel config. Use the existing distinct delivery HMAC secret for per-recipient deduplication. cPanel may still have both `pg` and `nodemailer` installed.
4. Verify unsigned calls cannot perform work; verify a staging signed claim on an empty queue, then one dummy booking with approved staging recipient addresses. Confirm one receipt and one notice per admin, no duplicates, no treatment/contact details in admin mail, and no booking for saving drafts. Enable production only when mailbox access, DNS, retention, authorized staff queue access, and user approval are ready.

The nonce migration follows the original intake, scheduling/guardrails and mail-delivery migrations. Reconcile migration history for manually applied tables rather than rerunning them. Valid signed operations purge nonces older than five minutes. Also schedule administrator-only `select ell_aesthetics_private.purge_booking_bridge_nonces();` every five minutes in Supabase Cron to clean up during idle periods; never grant it to the worker. The nonce table contains only random request identifiers and timestamps, no customer information. Supabase gateway auth is disabled only for this HMAC-authenticated function and the verification secret must remain private in both environments.

For the cPanel wrapper, install `scripts/booking-mail-cpanel-launch.cjs` as `run.cjs` next to the two worker scripts. In HTTPS bridge mode, the launcher takes its private settings from the existing owner-only env file and does not read any local database credential or certificate. A disabled worker still exits successfully without calling the bridge.
