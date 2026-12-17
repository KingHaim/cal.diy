# First-visit consent on private staging

Do not enable against `https://book.haimphysio.com`.

## Booking Fisio flags

- `FIRST_VISIT_CONSENT_STAGING=1`
- `NEXT_PUBLIC_FIRST_VISIT_CONSENT_STAGING=1`
- `FIRST_VISIT_CONSENT_STAGING_RECEIPT_KEY` (43+ URL-safe chars)
- Optional: `FIRST_VISIT_CONSENT_STAGING_EVENT_TYPE_ID` to limit event types
- Optional: `NEXT_PUBLIC_CONSENT_STAGING_VERIFY=1` plus `CONSENT_STAGING_DELIVERY=allowlisted-test` and `CONSENT_STAGING_MAILBOX` for email codes
- `CONSENT_GUEST_INTAKE_ENABLED=1`
- `CONSENT_GUEST_INTAKE_TOKEN` (same as Physio service token)
- `CONSENT_GUEST_INTAKE_ORIGIN` (HTTPS origin of the Physio staging app, no path)
- `NEXT_PUBLIC_WEBAPP_URL` must be the staging booking URL, never the live host

## Flow

Confirm → read/sign modal → server renders PDF → posts to Physio guest intake → receipt header on `/api/book/event`.

## Physio App

See `docs/consent-booking-staging.md` in physio-app. Mount only with `BOOKING_CONSENT_STAGING=1` on an empty private database. Review PDFs at `/consent-review/` as the configured owner. Another clinician account must not open the document.

## Railway (opencalendar / staging)

Private booking staging is a separate service (`caldiy-staging`) on the `opencalendar` project `staging` environment — never the production `caldiy` service / `book.haimphysio.com`.

- Booking staging URL: `https://caldiy-staging-staging.up.railway.app` (Railway domain target port `3000`)
- Physio staging intake origin: `https://physio-staging-staging.up.railway.app`
- Bake `NEXT_PUBLIC_FIRST_VISIT_CONSENT_STAGING=1` into the Docker build (Dockerfile ARG/ENV).
- Point `CONSENT_GUEST_INTAKE_ORIGIN` at that Physio URL; share `CONSENT_GUEST_INTAKE_TOKEN` with Physio `BOOKING_CONSENT_SERVICE_TOKEN`.
- Own Postgres in staging (`Postgres-NBxY`); empty schema via `prisma migrate deploy` on boot.
