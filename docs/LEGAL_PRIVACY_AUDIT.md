# Legal and privacy audit — Haim Physio booking

Date of review: 17 December 2026. This is an internal engineering note. It is not a legal opinion and it does not say that the practice is fully GDPR-compliant.

Two codebases were inspected:

- Booking site: this repository (`book.haimphysio.com`), a Cal.com / Cal.diy fork.
- Clinical record: `physio-app` (Flask). It is a separate application. Production booking does not send consent documents to it unless the staging consent workflow is deliberately turned on.

## Verified implementation

- Public booking pages are served by this app. The homepage lists home-visit durations and links to an external waiting list at `https://waitlist.haimphysio.com`.
- The previous patient-facing “terms” were not a practice document. The booker linked to `NEXT_PUBLIC_WEBSITE_TERMS_URL` / `NEXT_PUBLIC_WEBSITE_PRIVACY_POLICY_URL`, which defaulted to cal.com. Those links are now the pages in this app and are not read from the environment, so a stale cal.com URL cannot be served to patients.
- `physio-app` had a generic “TRXCKER” terms and privacy template (dated 20 June 2025), including a street address and `legal@trxcker.com` / `privacy@trxcker.com`. That text is a template for clinic software, not the patient booking terms. It was not copied into the new pages. The street address that appeared there was not republished.
- Booking records live in Prisma `Booking` (`responses`, attendees, location). The booker collects name, email, phone and the home address (`attendeeInPerson`). It does not collect date of birth or an identity document.
- Past-patient search (`POST /api/booking-patients`) requires an authenticated admin session and does not answer anonymous email or phone lookups.
- First-visit electronic consent exists as a staging workflow. It is blocked when `NEXT_PUBLIC_WEBAPP_URL` is `https://book.haimphysio.com`. The signed PDF is posted to Physio App only in that private staging setup. The signature is an on-screen drawing stored with a document version and a hash. It is not a qualified electronic signature.
- Signed PDFs in Physio App are encrypted at rest (Fernet) and opened only for the owning clinician after a treatment/patient binding check. A new signature does not overwrite a different PDF for the same treatment and version.
- Revoking a `UserConsent` row sets `is_active` to false. It does not delete the row. Withdrawal time is now stored when the migration has been applied. Signed treatment PDFs can be marked withdrawn without deleting the archive.
- Public booking creation is rate-limited. Cloudflare Turnstile runs only when `NEXT_PUBLIC_CLOUDFLARE_USE_TURNSTILE_IN_BOOKER=1`.
- Calendar and routine email descriptions are built by `getRichDescription`. They include the visit address, because the physiotherapist has to find the home. Clinical-looking field labels and signature images are now omitted from that text.
- Staff sign-in cookies are the NextAuth set (`session-token`, `callback-url`, `csrf-token`, `pkce.code_verifier`, `state`, `nonce`), HTTP-only for the session token, with a `__Secure-` prefix on HTTPS. The booker may store `timeOption.preferredTimeZone` in local storage. No advertising cookie was found on the public booking pages. PostHog and Google Analytics exist in the upstream app catalogue; they are not initialised on the public booking pages unless a key or an installed app turns them on. No PostHog `init` call was found.
- Sentry is initialised only when a DSN is set (client: production and `NEXT_PUBLIC_SENTRY_DSN_CLIENT`). Events are now scrubbed of request bodies, cookies and email addresses before send. Physio App no longer sets `send_default_pii` and no longer attaches the clinician email.

## Changes completed in this pass

- Booking Terms, Privacy Policy, Legal notice and Cookie Policy in English, Spanish and French, version `2026-12-17`.
- Two unchecked boxes on the confirmation step, plus the short privacy notice. Both are checked again on `POST /api/book/event` and `POST /api/book/recurring-event`. A direct request without them is rejected. The skip-confirm shortcut no longer bypasses the step.
- `LegalAcknowledgement` rows store document type, version, language, content hash, booking id, event type and a server timestamp. No IP address and no browser fingerprint. Existing bookings are not backfilled.
- Homepage links to the four legal pages.
- Clinical-field redaction in calendar/email descriptions.
- Consent withdrawal timestamp in Physio App, without deleting the historical PDF or the consent row.

## Potential compliance gaps

- The published locality is `29680 Estepona, Málaga`. Law 34/2002 (LSSI-CE) article 10 expects the service provider’s name, a geographic address, email and tax identification number (NIF/NIE). The full address and the tax number are not in the website because they were not supplied for publication. The legal notice says they are available on request. That is likely not enough for LSSI-CE.
- No healthcare-centre authorisation or NICA number was found. None is claimed. Home visits by a self-employed physiotherapist are not described as a licensed centre.
- Clinical records are not deleted automatically. Article 17 of Law 41/2002 requires at least five years from the end of each episode of care. This repository does not enforce that timetable, and it must not start deleting production records without a separate decision.
- Acknowledgement is written after the booking row is created. If that insert fails, the visit may exist without the legal row and the patient sees an error. There is no automatic rollback of the booking.
- API v2 (`apps/api/v2`) can create bookings without these acknowledgements. It was not exposed as the public booker. If that API is reachable from the internet, it is a bypass.
- The waiting list is a separate site. This repository does not show what it collects or which provider runs it.
- Railway project region, the live SMTP provider, and which calendar account is connected are configuration, not code. They were not read from production.
- A one-off script in Physio App and `production_email_fix.py` contain live-looking credentials. They are not repeated here. They should be rotated and removed from git history. See the checklist.
- Physio App’s AI chat route is hard-disabled (`AI_PRIVACY_DISABLED`). Older `patient_ai_conversations` rows may still exist. No Plaud, OpenAI or Anthropic call was found on the current chat path.
- PostHog calls remain in the signed-in product UI (`posthog.capture`). They no-op without an initialised client, but this should be confirmed in the built production bundle.
- Sentry and Resend are US companies when they are actually configured. No standard contractual clauses or DPAs were verified.
- The booker can still show many Cal.com languages. Checkbox copy falls back to English outside English, Spanish and French. The recorded language is the published document actually linked (`en`, `es` or `fr`).

## Items requiring configuration

- Apply `packages/prisma/migrations/20261217120000_add_legal_acknowledgement` before the new booking code serves patients.
- Apply Physio App revision `a1c4e8b92d10` before deploying the withdrawal columns.
- Unset `NEXT_PUBLIC_WEBSITE_TERMS_URL` and `NEXT_PUBLIC_WEBSITE_PRIVACY_POLICY_URL` if they are still set. The app no longer reads them for links, but a future merge might.
- Confirm `RESEND_API_KEY`, `EMAIL_SERVER` and `EMAIL_SERVER_HOST` for the booking app, and `MAIL_SERVER` for Physio App (code default is `smtp.gmail.com`; setup scripts mention Brevo).
- Confirm the Railway region for the booking database and for Physio App.
- Confirm whether Sentry DSNs are set in production.
- Confirm which calendar credential is connected (Apple, Google, or another).
- Do not enable `FIRST_VISIT_CONSENT_STAGING` on `https://book.haimphysio.com` until the consent workflow is reviewed for production.

## Items requiring contractual verification

- Data-processing terms with Railway.
- Data-processing terms and transfer tool with the email provider actually used (Resend, Brevo and/or Google).
- Data-processing terms with Sentry, if a DSN is set.
- Apple or Google calendar terms for the connected account.
- The waiting-list operator, if patients are sent there.

## Items requiring professional legal review

- Whether publishing only the postal locality satisfies LSSI-CE, and which address may be published without exposing a private home.
- The tax identification number to display.
- Whether home-visit physiotherapy in Andalusia needs any additional centre or advertising authorisation beyond college registration 7595.
- The retention schedule for booking rows, logs, backups and invoices, as distinct from the five-year clinical minimum.
- The wording of the clinical consent templates already in Physio App (`consent_template_en.html`, `consent_template_es.html`). They were not replaced.

## Verification run on 17 December 2026

- Vitest: `bookingAcknowledgement.test.ts`, `omitClinicalCalendarField.test.ts` and `content.test.ts` — 13 tests, 3 files, passed.
- `prisma validate` on `packages/prisma/schema.prisma` — valid. The new migration was not applied to any database.
- Physio App `python3 -m py_compile` on the edited modules and the new Alembic revision — passed. That database was not migrated.
- `@calcom/web` `type-check` still fails with hundreds of existing tRPC type errors in this checkout. After the Sentry callback return type was corrected, none of those errors were in the legal pages, the booking acknowledgement path, or the Sentry configs.
- Playwright, a production build and a browser pass of the legal pages were not run. A production build also publishes a Sentry release, which was left untouched.
