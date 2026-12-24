# Booking operations and launch checklist

Booking submissions are requests, not automatically confirmed appointments.
The versioned migrations create an intake table, rate limits, a private mail
outbox and the private operations queue. Apply new migrations in order on a
test project first, and reconcile the live migration history before using a CLI
push. Never copy production patient data into staging.

The owner-only `ell_aesthetics_private.booking_ops_queue` is the foundation for
a future portal. It contains submitted requests, preferences, branch, contact
details, workflow state and notification state. Drafts are excluded. No
anonymous, authenticated, website service key or mail-worker role has access to
the queue or transition function. Do not add it to exposed API schemas.
A named, approved clinic operator and branch-scoped authorization are required
before staff access is provisioned. Do not share the database owner login.

Allowed transitions: new → contacted/cancelled; contacted → confirmed/cancelled/closed;
confirmed → cancelled/closed. A human verifies availability and contacts the
customer before recording confirmation. The transition function compares the
expected state and records a status-only audit event; no automated clinical or
eligibility decision is made.

Before launch:
- [ ] Securely provision appointments@ellasaesthetics.pk and the private mail worker credentials.
- [ ] Confirm the restricted bridge and approved CEO/support notification destinations.
- [ ] Assign named clinic operator(s) and give only necessary branch access; confirm branch hours.
- [ ] Test explicit-consent submission in staging with synthetic data; test draft expiry only if enabled.
- [ ] Verify authenticated sender, customer receipt and both admin receipts, with reference-only notices.
- [ ] Verify delivery failure handling and operator ability to find the reference.
- [ ] Enable intake only after all checks; keep draft collection disabled until expiry is scheduled/tested.
- [ ] Monitor failures and keep the WhatsApp fallback available.

Keep keys/passwords out of Git, public content, logs and screenshots.

Deployment record: 20261224154250_booking_ops_queue.sql was applied in the SQL editor on December 24, 2026. Queue exists, RLS enabled and anon/authenticated/website-service/mail-worker SELECT privileges denied. The SQL editor does not add CLI migration history automatically.
