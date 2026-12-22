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
