# Legal document versioning

Version in force: `2026-12-17` (17 December 2026), the date these texts were published in the repository.

## Where the text lives

`apps/web/modules/legal/content.ts` holds the English, Spanish and French texts for:

- `TERMS` — `/booking-terms`
- `PRIVACY` — `/privacy`
- `LEGAL_NOTICE` — `/legal-notice`
- `COOKIES` — `/cookies`

The version string is `LEGAL_DOCUMENT_VERSION` in `packages/features/bookings/lib/legal/bookingAcknowledgement.ts`. The three languages of one document share section ids. A unit test fails if a language drops a section or if the version constant and the documents diverge.

## What is stored with a booking

Table `LegalAcknowledgement` (migration `20261217120000_add_legal_acknowledgement`):

| Column | Meaning |
| --- | --- |
| `documentType` | `TERMS` or `PRIVACY` |
| `documentVersion` | `2026-12-17` |
| `language` | `en`, `es` or `fr` — the document that was linked, not an unsupported booker locale |
| `contentHash` | SHA-256 of the JSON of that document, computed on the server |
| `bookingId` | The booking. Set null if the booking row is later deleted. The acknowledgement row remains. |
| `eventType` | `TERMS_ACCEPTED` or `PRIVACY_ACKNOWLEDGED` |
| `occurredAt` | Server time (`new Date()`), stored in UTC by the application |

The client’s hash is ignored. A request whose version is not the current constant is rejected, so an old cached page cannot record acceptance of a text that is no longer published.

Event types used elsewhere, not in this table yet:

- `CLINICAL_CONSENT_SIGNED` — Physio App `signed_treatment_consent` (version, PDF hash, encrypted PDF, `created_at`).
- `OPTIONAL_CONSENT_GRANTED` / `OPTIONAL_CONSENT_WITHDRAWN` — `user_consent.is_active` and `withdrawn_at`. No marketing checkbox exists on the booking form.

There is no backfill. Bookings made before this version have no acknowledgement rows. That absence means “not recorded”, not “accepted”.

## How to publish a new version

1. Edit the three languages together in `content.ts`. Keep the same section ids.
2. Change `LEGAL_DOCUMENT_VERSION` to the publication date (`YYYY-MM-DD`).
3. Run the legal unit tests. The hash test shows that a text change changes the hash.
4. Deploy. New bookings record the new version and the new hash. Older rows stay as they were.

Do not rewrite a published object in place under the same version. The hash would no longer match the rows already stored.

## Clinical documents

Physio App keeps each signed PDF under `(treatment_id, version)`. A different byte string for the same key is rejected. `withdraw_signed_consent` sets `withdrawn_at` and leaves the PDF. `POST /api/treatment/<id>/consent/<version>/withdraw` is limited to the owning clinician.

`POST /api/consent/<id>/revoke` deactivates a `UserConsent` and sets `withdrawn_at` the first time. The row is not deleted.
