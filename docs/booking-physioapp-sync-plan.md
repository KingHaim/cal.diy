> **Scoping only.** This issue is a written plan. No code has been changed, merged or deployed. Implementation starts only after Jaime approves the plan and answers the open questions at the end.
>
> Source revisions inspected (read-only): `KingHaim/cal.diy` `main` @ `799cba3` (merge of PR #15), `KingHaim/physio-app` `main` @ `6c1f24c`.

## Resumen (ES)

Cuando se crea una reserva en book.haimphysio.com, enviar automáticamente a PhysioApp (app.haimphysio.com) el **nombre, apellido y email** del paciente. PhysioApp busca primero un paciente con ese email (sin distinguir mayúsculas, sin espacios sobrantes). Si lo encuentra, vincula la reserva. Si no, crea una **entrada pendiente de revisión** para que Jaime la vincule a un paciente existente o cree un paciente nuevo. La sincronización **nunca** debe bloquear ni romper la reserva, el envío de emails ni el guardado en el calendario de iCloud.

---

## 1. Goal

1. Every booking created on `book.haimphysio.com` automatically pushes the patient's **first name, surname and email** into PhysioApp.
2. PhysioApp **auto-matches on email first**, comparing trimmed and lower-cased values.
3. If there is no match, PhysioApp creates a **pending/review entry**. From there Jaime can either **link the booking to an existing patient** or **create a new patient** from the booking data.

## 2. Invariants (must hold after the change)

| Invariant | Current state (verified) | Requirement for this work |
|---|---|---|
| Patient-facing emails show sender `haim@haimphysio.com` | **Gap found.** `cal.diy` sets the sender from `EMAIL_FROM` (`packages/lib/serverConfig.ts`: `from: process.env.EMAIL_FROM`, used by `packages/emails/templates/_base-email.ts`). `EMAIL_FROM`, `EMAIL_FROM_NAME` and `EMAIL_SERVER_*` are set on the Railway `caldiy` service and on `reminders`, but their values are hidden from this integration. Recent booking confirmation and cancellation emails in the connected Gmail show **`From: Haim Ganancia <jaimeganancia@gmail.com>`**, which suggests `EMAIL_FROM` is currently the Gmail address (Gmail SMTP sends as the authenticated account). | This integration must not send any email and must not change `EMAIL_FROM`/`EMAIL_FROM_NAME`. Fixing the sender is a separate config task (set `EMAIL_FROM=haim@haimphysio.com` on `caldiy` and `reminders`, and send through a provider allowed to send as that domain, e.g. Resend). Confirm the exact value in Railway before changing it. |
| Bookings are saved to Jaime's **iCloud calendar**, not Google | `cal.diy` writes calendar events through `EventManager` inside `RegularBookingService` (`eventManager.create/reschedule`), using the organizer's destination calendar. iCloud is reached through the CalDAV app (`packages/app-store/caldavcalendar`). The destination is a DB setting, not code. | The sync must not touch `EventManager`, calendar credentials, destination-calendar settings, or `BookingReference`. It runs **after** the calendar write and never writes to any calendar. PhysioApp must **not** push these bookings to its own Google Calendar integration (`app/google_calendar_service.py`). |
| Booking creation never hangs or fails because of PhysioApp | Today's consent proxy (`staging-consent`) runs **before** the booking and returns `503` when PhysioApp rejects, which blocked bookings earlier today. | The patient sync is **post-commit, non-blocking, best-effort with retries**. A PhysioApp outage, timeout, 4xx or 5xx is logged and retried later. It never changes the booking response. |
| Consent flow stays off | Consent steps are currently disabled via `FIRST_VISIT_CONSENT_STAGING` / `NEXT_PUBLIC_FIRST_VISIT_CONSENT_STAGING` on `caldiy`. | The patient sync must work with consent **off**, and must not depend on consent flags, versions or receipts. |
| No merge/deploy without Jaime's OK | Merging to `main` auto-deploys on Railway. | PRs stay open until Jaime approves. |

## 3. What exists today

### 3.1 `cal.diy` booking creation path
- `POST /api/book/event` → `apps/web/pages/api/book/event.ts` → `RegularBookingService.createBooking` (`packages/features/bookings/lib/service/RegularBookingService.ts`). The admin "book for existing/past patient" flow (PRs #3, #6, #8, `PastPatientPicker`, `/api/booking-patients`) goes through the same endpoint.
- Request fields: `req.body.responses.name`, `responses.email`, `responses.attendeePhoneNumber`, `responses.notes`, plus `start`, `end`, `eventTypeId`, `rescheduleUid`.
- **Name / surname:** the name field has two variants (`packages/features/form-builder/fieldTypes.ts`):
  - `fullName`: `responses.name` is a string.
  - `firstAndLastName`: `responses.name = { firstName, lastName }`. Commit `58cffb6` ("translate Spanish last_name as Apellido") fixed the Spanish label of this split variant, so the live form most likely uses it. Verify on the live event type.
  - `RegularBookingService` builds `invitee.firstName`/`invitee.lastName` from the object form (empty strings for the string form) and `fullName = getFullName(bookerName)`.
- **Storage:** `Attendee` has only `name` (full name), `email`, `phoneNumber`, `timeZone`, `locale`. There are no first/last name columns. The split values survive only in `Booking.responses` (JSON), which stores the raw `responses`.
- `Booking` has `uid`, `startTime`, `endTime`, `eventTypeId`, `status`, `responses`, `fromReschedule` (set to the previous booking's `uid` on reschedule, `handleNewBooking/createBooking.ts`), `rescheduled`.
- Order inside `RegularBookingService`: DB insert → calendar create/reschedule via `EventManager` (iCloud) → confirmation emails → `handleWebhookTrigger` (`BOOKING_CREATED` / `BOOKING_RESCHEDULED`, awaited).
- Cancellations go through `packages/features/bookings/lib/handleCancelBooking.ts`, which triggers `BOOKING_CANCELLED`.

### 3.2 Existing `cal.diy` → `physio-app` plumbing (reusable pattern)
- `packages/features/bookings/lib/service/guestConsentIntake.server.ts` (server-only):
  - Config: `CONSENT_GUEST_INTAKE_ENABLED` (must be `"1"`), `CONSENT_GUEST_INTAKE_ORIGIN` (HTTPS origin only, no path), `CONSENT_GUEST_INTAKE_TOKEN` (43–128 chars of `[A-Za-z0-9_-]`).
  - Calls `POST {origin}/internal/booking-consent/guest` and `POST {origin}/internal/booking-consent/prior` with `Authorization: Bearer <token>`, `redirect: "error"`, `cache: "no-store"`, `AbortSignal.timeout(6000)`. Errors are swallowed into generic errors.
  - These three vars are present on the production `caldiy` service.
- `physio-app` receiver: `app/routes/booking_guest_intake.py` (`create_booking_guest_intake`), mounted by `app/staging_consent.py` only when `BOOKING_CONSENT_STAGING=1` (production also needs `BOOKING_CONSENT_ALLOW_PRODUCTION=1`).
  - Auth: constant-time `compare_digest` against `Bearer ` + `BOOKING_CONSENT_SERVICE_TOKEN`, and `request.is_secure` is required. Session cookies are never accepted. CSRF-exempt.
  - Clinician is fixed by `BOOKING_CONSENT_OWNER_ID`; scope is `BOOKING_CONSENT_SCOPE` (default `booking_fisio`). The request cannot choose the clinician or chart.
- **Caveat:** this receiver is tied to the consent mount and consent version allowlist (`BOOKING_CONSENT_VERSION`, default `fixture-home-2`). A version mismatch caused today's `409` → `503`. **Recommendation:** give the patient sync its own route and its own enable flag, so consent on/off or version changes can never break it. Reuse the same auth pattern, and optionally the same token.

### 3.3 `physio-app` models and review flows
- `Patient` (`app/models.py`): `id`, `user_id` (clinician owner), `portal_user_id`, **single `name` field** (no separate surname column), `email`, `phone`, `status` (`Active`…), address fields, `preferred_location`. `name`/`email`/`phone` go through `encrypt_text`/`decrypt_text`. With `DISABLE_ENCRYPTION` writes are plaintext, but **legacy Fernet ciphertext can still be present**, so SQL `WHERE email = …` is not reliable. Match in Python on the decrypted property, normalized.
- `Treatment` (`app/models.py`): the appointment/session record. Fields include `patient_id`, `treatment_type`, `status` (`Scheduled`…), `created_at` (the Calendly flow stores the appointment start here), `calendly_invitee_uri`, `google_calendar_event_id`.
- `UnmatchedCalendlyBooking` (`app/models.py`): **existing pending-review model** for Calendly: `user_id`, `name`, `email`, `event_type`, `start_time`, `calendly_invitee_id`, `status` (`Pending`/`Matched`/`Ignored`), `matched_patient_id`.
  - UI: `/calendly/review` → `review_calendly_bookings.html`.
  - `/calendly/match_booking/<id>` links to a chosen patient and creates a `Treatment`.
  - `/calendly/create_patient_from_booking/<id>` reuses a patient with the same email if one exists, otherwise creates one, then creates a `Treatment`.
  - This is the closest existing "link vs create new" workflow. Reuse its UX, but note that its email lookup is exact and SQL-side, so it would miss case differences and encrypted rows.
- Consent pending queue: `PendingBookingConsent` (`app/pending_booking_consent.py`, table `pending_booking_consent`, keyed by `booking_scope`+`draft_ref`, with `signer_name`, `signer_email`, `reviewed_at`, `approved_patient_id`), review UI `app/routes/pending_booking_review.py` at `/consent-review` (`consent_review.html`), chart link `BookingConsentChartLink`. By design it **never auto-links by email**, and it is consent-specific. Use it as a reference for idempotent inserts and guarded review actions, not as the storage for bookings.
- `BOOKING_CONSENT_*` vars are present on the production `physio-app` service (`BOOKING_CONSENT_STAGING`, `BOOKING_CONSENT_ALLOW_PRODUCTION`, `BOOKING_CONSENT_SERVICE_TOKEN`, `BOOKING_CONSENT_OWNER_ID`, intake/archive keys). `BOOKING_CONSENT_VERSION` is not set, so it defaults to `fixture-home-2`.

## 4. Proposed design

### 4.1 Flow
```
Patient books on book.haimphysio.com
  → cal.diy creates booking, writes iCloud event, sends emails   (unchanged)
  → cal.diy records a sync job in an outbox table                (fast local DB write, errors swallowed)
  → background sender POSTs job to PhysioApp                     (timeout ~5 s, retries with backoff)
      → PhysioApp upserts by booking UID (idempotent)
      → email match (trim + lowercase, decrypted) against clinician's patients
          1 match   → status=matched, link patient (optionally create Treatment)
          0 matches → status=pending  (review queue)
          >1 matches→ status=pending, reason=ambiguous
  → Jaime reviews pending entries: link to existing patient | create new patient | ignore
```

### 4.2 Payload mapping (cal.diy → PhysioApp)

`POST {PHYSIO_PATIENT_SYNC_ORIGIN}/internal/booking-patients/sync`
Headers: `Authorization: Bearer <token>`, `Content-Type: application/json`

| Payload field | Source in cal.diy | Notes |
|---|---|---|
| `event` | `created` / `rescheduled` / `cancelled` | Derived from `rescheduleUid` and the cancel handler |
| `bookingUid` | `Booking.uid` | **Idempotency key** |
| `previousBookingUid` | `rescheduleUid` / `Booking.fromReschedule` | Only for reschedules |
| `firstName` | `responses.name.firstName` if object; else first token of string name | Trimmed |
| `lastName` | `responses.name.lastName` if object; else the rest of the string name | May be empty. A heuristic split of a full name is only a hint for review |
| `fullName` | `Attendee.name` / `getFullName(responses.name)` | Always sent |
| `email` | `responses.email` / `Attendee.email` | Sent trimmed + lowercased. PhysioApp normalizes again |
| `phone` | `Attendee.phoneNumber` | Optional, helps Jaime review |
| `start`, `end` | `Booking.startTime`, `Booking.endTime` (ISO 8601 UTC) | |
| `attendeeTimeZone` | `Attendee.timeZone` | |
| `eventTypeId`, `eventTypeTitle` | `Booking.eventTypeId`, event type title | |
| `notes` | `responses.notes` | Optional. Decide whether to send (see open questions) |
| `status` | `Booking.status` | |
| `creationSource` | web vs admin-created | Lets PhysioApp treat admin bookings differently if wanted |
| `sentAt` | timestamp | Ordering/debugging |

Do **not** send consent PDFs, signatures, payment data or calendar references.

### 4.3 Non-blocking and reliable delivery (cal.diy)
- **Preferred: transactional outbox.** Add a `PhysioPatientSyncJob` table (`id`, `bookingUid`, `event`, `payload` JSON, `attempts`, `nextAttemptAt`, `lastError`, `deliveredAt`, unique on `bookingUid`+`event`+`payload hash`).
  - After the booking is committed and calendar/email steps are done, insert the job inside a `try/catch` that only logs. Never `await` the HTTP call in the request path.
  - A sender drains the outbox: either fire-and-forget right after insert, plus a periodic drain from the existing `reminders` cron (every 30 min), or a small interval in the app.
  - Retry with exponential backoff (e.g. 1 min, 5 min, 30 min, 2 h, up to ~24 h), then mark `failed` and log. Optionally alert via ntfy.
- **Minimal alternative:** fire-and-forget `fetch` with `AbortSignal.timeout(5000)` after the response is built, with failures only logged. Simpler, but events are lost if PhysioApp is down. Not recommended without a retry path.
- Feature flag `PHYSIO_PATIENT_SYNC_ENABLED=1`, so it can be turned off instantly without a code revert.
- Optional later addition: a read-only reconciliation endpoint or script that lists recent bookings missing from PhysioApp.

### 4.4 PhysioApp receiver
- New blueprint `app/routes/booking_patient_sync.py`, mounted by a new `app/booking_patient_sync.py` when `BOOKING_PATIENT_SYNC_ENABLED=1`. Independent of `BOOKING_CONSENT_STAGING`.
- Auth identical to guest intake: `compare_digest` on `Authorization: Bearer <BOOKING_PATIENT_SYNC_TOKEN>` (or reuse `BOOKING_CONSENT_SERVICE_TOKEN`, see open questions), require HTTPS, CSRF-exempt, `Cache-Control: no-store`. Owner fixed by `BOOKING_PATIENT_SYNC_OWNER_ID` (or `BOOKING_CONSENT_OWNER_ID`).
- Validate strictly: JSON only, size limit (e.g. 16 KB), required `bookingUid`, `event`, `email`, `start`. Return `400` on invalid input, `401` on bad auth.
- Responses: `200 {"status": "matched" | "pending" | "updated" | "cancelled" | "duplicate"}`. Never return patient data to cal.diy.

### 4.5 New table `booking_patient_sync` (PhysioApp)
| Column | Purpose |
|---|---|
| `id` | PK |
| `owner_id` | Clinician (`user.id`), from config |
| `booking_uid` | cal.diy `Booking.uid`, **UNIQUE** with `owner_id` |
| `previous_booking_uid` | Reschedule chain |
| `first_name`, `last_name`, `full_name` | From booking |
| `email` | Normalized (trim + lowercase) |
| `phone` | Optional |
| `start_time`, `end_time` | UTC |
| `event_type_title` | |
| `notes` | Optional |
| `booking_status` | `accepted` / `cancelled` / `rescheduled` |
| `status` | `pending` / `matched` / `created` / `ignored` |
| `match_reason` | `email` / `no_match` / `ambiguous` / `manual` |
| `patient_id` | Linked `Patient.id` (nullable) |
| `treatment_id` | Created `Treatment.id` if appointments are mirrored (nullable) |
| `created_at`, `updated_at`, `reviewed_at`, `reviewed_by` | Audit |

Schema creation: add an idempotent `CREATE TABLE IF NOT EXISTS` / additive migration in the same style as `_ensure_pending_signer_columns`, or a reviewed migration. Take a DB backup first.

### 4.6 Email auto-match
1. Normalize the incoming email: `strip().lower()`.
2. Load the clinician's patients (`Patient.user_id == owner_id`, optionally clinic-accessible patients; see open questions).
3. Compare against `(patient.email or "").strip().lower()` using the **decrypted property**, so legacy ciphertext still matches. Skip patients without an email.
4. Exactly **one** match → `status=matched`, `patient_id`, `match_reason=email`.
5. **Zero** matches → `status=pending`, `match_reason=no_match`.
6. **More than one** match (e.g. duplicates or family members sharing an email) → `status=pending`, `match_reason=ambiguous`, with the candidates shown in the review UI.
7. Never auto-create a patient. Never overwrite patient fields from booking data automatically.

### 4.7 Idempotency, reschedules, cancellations
- **Duplicate delivery** of the same `bookingUid` + `event`: upsert. If the row exists, return `duplicate`/`updated` without creating a second row or a second `Treatment`.
- **Reschedule** (`event=rescheduled`, new `bookingUid`, `previousBookingUid`): find the row for `previousBookingUid`. Update it to the new `booking_uid`, start/end and `booking_status=accepted`, and **keep** its `status`/`patient_id`. If the previous row is missing, treat it as `created`. If the email changed on reschedule, re-run matching only if the row is still `pending`.
- **Cancellation** (`event=cancelled`): set `booking_status=cancelled`. If still `pending`, move it to `ignored` (or keep it visible with a "cancelled" badge; see open questions). If a `Treatment` was mirrored, mark it cancelled rather than deleting it. Never delete patients.
- Events arriving out of order (e.g. a cancel before the create retry): keep the latest by `sentAt`, and make a cancel for an unknown UID create a cancelled row so a late create does not reopen it.

### 4.8 Review workflow (PhysioApp UI)
- New page `/booking-sync/review` (nav badge with the pending count), modelled on `/calendly/review` and `/consent-review`. Login required, clinician-only, CSRF-protected POST.
- Each pending row shows first name, surname, email, phone, appointment date/time (Europe/Madrid), event type, and the reason (`no_match` / `ambiguous`), plus suggested patients (same surname or similar name).
- Actions:
  - **Link to existing patient:** pick from the patient list (search by name/email). Sets `patient_id`, `status=matched`, `match_reason=manual`. Optional checkbox to copy the booking email to the chart only if the chart email is empty (same guard as `can_apply_booking_email_to_chart`, which excludes minors).
  - **Create new patient:** pre-filled with `first_name + " " + last_name` (or `full_name`), email, phone. Before creating, re-run the email match and warn if a patient now exists. Sets `status=created`.
  - **Ignore:** sets `status=ignored`.
- If mirroring appointments is approved: linking or creating also creates a `Treatment` (`status='Scheduled'`, `created_at=start_time`, `treatment_type=event_type_title`), as the Calendly flow does. It must not call Google Calendar.

## 5. File-by-file change list (proposed, not implemented)

### `KingHaim/cal.diy`
| File | Change |
|---|---|
| `packages/prisma/schema.prisma` + new migration | Add `PhysioPatientSyncJob` outbox table (additive only) |
| `packages/features/bookings/lib/service/physioPatientSync.server.ts` (new) | Build the payload (name split, normalization), insert outbox job, drain/send with timeout and backoff. Server-only. Never throws to caller |
| `packages/features/bookings/lib/service/RegularBookingService.ts` | After booking, calendar and email steps, enqueue `created` or `rescheduled` (with `previousBookingUid`). Wrapped in try/catch. No change to `EventManager`, emails or consent checks |
| `packages/features/bookings/lib/handleCancelBooking.ts` | Enqueue `cancelled` after the cancellation is committed, same guard |
| `apps/web/app/api/cron/physio-patient-sync/route.ts` (new) or hook in the `reminders` cron | Periodic outbox drain for retries |
| Tests | Unit tests for name splitting (object vs string), normalization, payload; integration test that a PhysioApp timeout/500 does not fail `POST /api/book/event` |
| `.env.example` | Document new variable **names** only |

New env vars on Railway `caldiy` (names only): `PHYSIO_PATIENT_SYNC_ENABLED`, `PHYSIO_PATIENT_SYNC_ORIGIN` (could reuse `CONSENT_GUEST_INTAKE_ORIGIN`), `PHYSIO_PATIENT_SYNC_TOKEN` (could reuse `CONSENT_GUEST_INTAKE_TOKEN`), optional `PHYSIO_PATIENT_SYNC_TIMEOUT_MS`.

### `KingHaim/physio-app`
| File | Change |
|---|---|
| `app/booking_patient_sync.py` (new) | Model `BookingPatientSync`, mount function gated by `BOOKING_PATIENT_SYNC_ENABLED`, idempotent table creation |
| `app/booking_patient_match.py` (new) | Normalized, decrypt-aware email matching; returns matched / pending / ambiguous |
| `app/routes/booking_patient_sync.py` (new) | `POST /internal/booking-patients/sync` receiver with Bearer auth, validation, upsert, reschedule/cancel handling |
| `app/routes/booking_patient_review.py` (new) | `/booking-sync/review`, link, create-new, ignore actions |
| `app/templates/booking_patient_review.html` (new), `app/templates/match_booking_patient.html` (new, optional) | Review UI |
| `app/__init__.py` | Mount the new blueprints behind the flag. Add the pending count to the nav context |
| `app/templates/base.html` | Nav link + badge (only when enabled) |
| `tests/test_booking_patient_sync.py` (new) | Auth, idempotency, case/whitespace matching, legacy encrypted email, ambiguous match, reschedule, cancel, review actions |

New env vars on Railway `physio-app` (names only): `BOOKING_PATIENT_SYNC_ENABLED`, `BOOKING_PATIENT_SYNC_TOKEN`, `BOOKING_PATIENT_SYNC_OWNER_ID`.

### Rollout (after approval)
1. Open PRs in both repos. Do not merge.
2. Back up the PhysioApp DB. Deploy PhysioApp first with the receiver enabled, then cal.diy with the sync still disabled.
3. Enable `PHYSIO_PATIENT_SYNC_ENABLED` on a test booking, and check iCloud, emails and the review queue.
4. Rollback = set the flags to `0`. No code revert needed.

## 6. Open questions for Jaime

1. **Appointments:** should a matched booking also create a scheduled session (`Treatment`) in PhysioApp, or only link the patient record? (The calendar stays in iCloud either way.)
2. **Auto-match result:** when the email matches exactly one patient, link silently, or still show it in a "matched automatically" list for a quick check?
3. **Shared emails:** if two patients share an email (e.g. a parent booking for a child), always send to review as ambiguous? Should the name be used as a tiebreaker hint?
4. **Admin bookings:** should bookings Jaime creates himself from the admin "past patient" picker also be synced? (They would normally auto-match.)
5. **Notes/phone:** OK to send the booking phone and notes to PhysioApp, or only name, surname and email?
6. **Cancellations:** hide cancelled pending entries automatically, or keep them visible with a "cancelled" label?
7. **Token:** use a new dedicated `BOOKING_PATIENT_SYNC_TOKEN`, or reuse the existing consent service token?
8. **Existing consent review queue:** keep it separate from this new booking review queue? (Recommended: yes.)
9. **Sender address:** booking emails currently arrive from `Haim Ganancia <jaimeganancia@gmail.com>`. Should we plan a separate change so they come from `haim@haimphysio.com`?
10. **Past bookings:** backfill bookings already made before the sync goes live, or start from the switch-on date only?
