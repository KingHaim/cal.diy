# Data-processing inventory

Internal note, 17 December 2026. “Active” means the running code path sends or stores the data when the relevant configuration is present. “Unused” means the code or dependency exists but no patient-booking path was found that calls it. Production environment values were not read. No secrets are copied here.

## Booking application (this repository)

| Provider or store | Status | Purpose | Categories | Location / transfer |
| --- | --- | --- | --- | --- |
| Railway | Active for this deployment, from project docs (`caldiy` production, `caldiy-staging` staging). Not re-checked against the live project. | Hosts the Next.js app and Postgres. | Booking data stored in Postgres: name, email, phone, address, booking responses, legal acknowledgement rows. | Region not verified. No DPA verified. Do not describe as EU-only. |
| Postgres (`Booking`, `Attendee`, `LegalAcknowledgement`) | Active | System of record for appointments and for terms acceptance / privacy acknowledgement. | As above. Clinical notes are not a separate booking column. | Same as the database host. |
| Resend (`smtp.resend.com`) | Code path. Used only if `RESEND_API_KEY` is set. | Transactional email. | Name, email, appointment time, visit address. Signature images and clinical-labelled fields are omitted from the description. | Resend, Inc. (United States). Transfer tool not verified. |
| Generic SMTP / sendmail | Code path if Resend is unset (`EMAIL_SERVER` or `EMAIL_SERVER_HOST`). | Same emails. | Same categories. | Depends on the host configured. Not verified. |
| Calendar integration (Apple Calendar, Google Calendar, CalDAV, Microsoft 365 and other app-store calendars) | Capability. The connected account was not verified. | Puts the visit on the practitioner calendar. | Time, name, email, phone, visit address. Clinical labels and `data:image` signatures are stripped from the description. | Depends on the connected service. Apple and Google may process outside the EU. Not verified. |
| Physio App guest intake | Staging only. Refused when the web app URL is `https://book.haimphysio.com`. | Archives a signed first-visit consent PDF. | Identity fields needed for the draft, the PDF, document version. | Staging origin documented as a Railway URL. Production flag must stay off until reviewed. |
| Sentry | Active only if a DSN is set. Client init is production-only. | Error reports. | Technical error data. Request body, cookies and email are removed in `beforeSend`. | Sentry (United States). DPA and transfer tool not verified. |
| NextAuth cookies and `localStorage` time zone | Active as strictly necessary storage. | Staff session; booker clock. | Session identifier; time zone string on the device. | Browser. Not advertising. |
| Google sign-in link on the homepage | Active link to `/account/login/google`. | Practitioner sign-in, not the patient booking form. | The practitioner’s Google account, if used. | Google. Not used to book a visit. |
| CloudFront avatar on the homepage (`d3v0px0pttie1i.cloudfront.net`) | Active image request. | Profile photo. | Browser IP to that CDN. No booking form. | Amazon CloudFront. |
| Waiting list `https://waitlist.haimphysio.com` | External link only. | Separate page. | Unknown to this repository. | Unknown. |
| PostHog, GA4, GTM, Meta pixel, Plausible and other analytics apps | Present in the upstream app catalogue and some signed-in UI calls `posthog.capture`. No `posthog.init` on the booking pages. | Would be analytics if installed and keyed. | Not sent by the public booker unless an app is installed. | Do not enable without a consent banner. |
| Stripe and other payment apps | Present in the app catalogue. Not described as the patient payment method. | Would process a fee only if an event is priced and a payment app is connected. | Unknown; no price is hard-coded in the new terms. | Not verified. |
| Vercel (`VERCEL_URL`, BotID) | Upstream / optional. BotID runs only if `NEXT_PUBLIC_VERCEL_USE_BOTID_IN_BOOKER=1`. Project docs place hosting on Railway. | Not the documented production host. | Request metadata if BotID is enabled. | Not verified as active. |
| Cloudflare Turnstile | Optional (`NEXT_PUBLIC_CLOUDFLARE_USE_TURNSTILE_IN_BOOKER=1`). | Bot check on booking POST. | Token, IP at Cloudflare. | Only if enabled. |
| Plaud, OpenAI, Anthropic and other LLM APIs | Not found in the booking app. | — | — | — |

## Clinical application (physio-app)

| Provider or store | Status | Purpose | Categories | Location / transfer |
| --- | --- | --- | --- | --- |
| `DATABASE_URL` (Postgres or local SQLite default) | Active configuration slot. The live host was not opened. | Clinical record: patients, treatments, consent archive. | Identity, contact, health record, signed PDF. | Not verified. Do not assume Supabase. |
| Supabase | A migration script contains a connection string. It is not the app’s configured database URL. | Historical script only, unless someone still runs it. | Would be the database contents. | The hostname in that script is an EU pooler. Treat the embedded credential as compromised. Rotate it. |
| Brevo (`smtp-relay.brevo.com`) | Named in setup scripts and `production_email_fix.py`. | Email if `MAIL_SERVER` is set to Brevo. | Whatever the message contains. | Brevo is established in the EU. DPA not verified. The script also contains a mail secret. Rotate it. |
| Gmail (`smtp.gmail.com`) | Default `MAIL_SERVER` when the variable is unset. | Email if that default is what production uses. | Message content. | Google. Transfer tool not verified. |
| Sentry | Initialised only if `SENTRY_DSN` is set. PII flag now off. | Errors. | Technical data; email no longer attached. | Sentry. DPA not verified. |
| Stripe | Initialised if `STRIPE_SECRET_KEY` is set. Webhook route exists. | Software subscription / payments in the clinical app, not the public booking checkbox. | Billing data if used. | Stripe. Not verified as patient checkout. |
| Google Calendar fields | Columns exist (`3ee95b6c9aa6`). | Optional calendar sync from the clinical app. | Appointment details if connected. | Google, if connected. Not verified. |
| AI chat | Route returns 503 `AI_PRIVACY_DISABLED` before calling a provider. | Disabled. | Historical rows may remain in `patient_ai_conversations`. | No current outbound LLM call found. |
| Railway | Staging URL is documented for the consent intake. Production host of Physio App was not opened. | Hosting, if that is where it runs. | Clinical data on that host. | Region not verified. |

## What is not sent on purpose

- Clinical histories, diagnoses and signature images are filtered out of the booking calendar/email description.
- Legal acknowledgement rows do not store IP addresses or user-agent fingerprints.
- The booking form does not ask patients to type a medical history into the general fields. The privacy policy tells them not to.
