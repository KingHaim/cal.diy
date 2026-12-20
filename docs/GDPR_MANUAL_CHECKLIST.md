# GDPR and LSSI checklist — still manual

Severity is about going live with the pages added in this change, not a certification.

## Critical

- [ ] Run the booking migration `20261217120000_add_legal_acknowledgement` on the booking database **before** the new application version starts taking bookings. The acknowledgement insert happens after the booking row is created. A missing table turns a successful booking into an error response.
- [ ] Run Physio App Alembic revision `a1c4e8b92d10` before deploying the `withdrawn_at` columns. Until then, loading `UserConsent` can fail because the model expects the column.
- [ ] Rotate credentials that are stored in the Physio App git tree (`production_email_fix.py`, the Supabase URL in `migrar_treatment.py`, and any copy of those values in Railway or email providers). Remove them from the files and from history. Do not paste the old values into tickets.
- [ ] Confirm this build is not deployed with `FIRST_VISIT_CONSENT_STAGING=1` on `https://book.haimphysio.com`.
- [ ] Decide the address and NIF/NIE that may be published, and add them to the legal notice. The current page only shows `29680 Estepona, Málaga` and says the rest is available on request.

## Important

- [ ] Read the Railway region for the booking Postgres and for Physio App. If it is outside the EEA, sign a transfer tool (or move the project) before relying on the hosting.
- [ ] Identify the live booking SMTP (`RESEND_API_KEY` versus `EMAIL_SERVER` / `EMAIL_SERVER_HOST`) and the live Physio App `MAIL_SERVER` (Gmail default versus Brevo). Sign the processor terms for the one that is actually used.
- [ ] If `SENTRY_DSN` or `NEXT_PUBLIC_SENTRY_DSN_CLIENT` is set, sign Sentry’s data-processing terms and confirm the scrubbed payload in a real event.
- [ ] See which calendar credential is connected. Confirm the event body contains the address and contact details and does not contain clinical notes.
- [ ] Check whether `apps/api/v2` is exposed. It does not enforce the new acknowledgements.
- [ ] Confirm PostHog, GA4 and similar app-store apps are not installed on the public event types.
- [ ] Point the waiting-list site at its own privacy notice, or document that operator in this inventory.
- [ ] Have counsel read the Booking Terms, Privacy Policy and the existing Physio App consent templates.

## Recommended

- [ ] Set a written retention period for security logs and backups. The policy says they are limited and does not promise a number of days.
- [ ] Separate invoice retention (tax and commercial law) from the five-year clinical minimum in the practice’s own calendar. Do not turn on automatic deletion of clinical rows.
- [ ] Replace the CloudFront profile image with a file served by this site if that third-party request is not wanted.
- [ ] After deploy, book a synthetic appointment in English, Spanish and French, cancel it from the email link, and read the calendar event.
- [ ] Keep `docs/LEGAL_PRIVACY_AUDIT.md` next to the next version bump.

## Explicitly not done

- No production database was modified.
- No production email was sent.
- No deploy and no git push.
- Existing bookings were not marked as having accepted the new documents.
- Clinical records were not deleted.
