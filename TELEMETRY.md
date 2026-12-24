# Optional website telemetry

No telemetry destination is configured here. Confirm the Google Analytics web
property, Tag Manager web container and Sentry project belong to Ella's before
adding IDs in server deployment settings. No real visitors should be measured
until the matching privacy notice and the test checklist below are reviewed.

## Google

Set `NEXT_PUBLIC_GTM_ID` to the verified web container ID. If GTM is used, create
one Google tag associated with the approved GA4 property and set
`send_page_view=false`, disable Google signals and ads personalization, disable
Enhanced Measurement including history-driven page views, form interactions,
outbound clicks, site search, downloads, scrolls and video engagement.
Create exactly one GA4 Event tag (event name `page_view`) triggered by custom
event `ellas_public_page_view` with data-layer variables `page_location`,
`page_path`, and empty `page_referrer`. Disable cross-domain linking.
Never add tags inspecting parent DOM, customer information, or treatment context.
Review the container before publishing. Do not add a second stand-alone GA tag.

If no GTM container exists, `NEXT_PUBLIC_GA4_ID` enables the direct tag instead.
Both configured means GTM wins; direct tag is skipped. GTM/GA executes in a
sandboxed, opaque-origin frame after explicit consent, without referrer,
query-string, form, treatment, booking or contact access. This is intentionally
conservative: cookie-backed attribution and identifiable sessions are not a
goal. Confirm actual GA events work with the sandbox before production activation.
If they do not, keep Google integration disabled; do not remove sandboxing as
a workaround. Analytics preferences allow withdrawal and remove the frame.

## Sentry

Set `SENTRY_DSN` to the verified hosted project DSN and `SENTRY_ENABLED=1` only
after security review. Enable Sentry's Prevent Storing of IP Addresses and
server-side scrubbing. Only generic server error reports for approved public
information routes are generated; no browser instrumentation, replay,
tracing, request data, exception strings, stack, breadcrumbs, session or
customer details. This is not full-stack error tracing; expand coverage only
after privacy review. No upload token or source maps required.

## Release checklist

- Verify correct project ownership, IDs and a published restricted GTM container.
- Verify no Google requests before consent, after decline or withdrawal, or on
  book/contact/treatment/branch routes. Verify one page_view per eligible route,
  clean page_location, no referrer/query or booking data, using a test property.
- Verify Sentry generic diagnostic with a test fault and inspect received event.
  Verify no diagnostics for booking/contact/treatment routes.
- Confirm data storage and retention settings; leave flags off if tests fail.
