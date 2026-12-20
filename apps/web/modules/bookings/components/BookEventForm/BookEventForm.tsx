import process from "node:process";
import { getPaymentAppData } from "@calcom/app-store/_utils/payments/getPaymentAppData";
import { useBookerStoreContext } from "@calcom/features/bookings/Booker/BookerStoreProvider";
import { useBookerTime } from "@calcom/features/bookings/Booker/hooks/useBookerTime";
import type { UseBookingFormReturnType } from "@calcom/features/bookings/Booker/hooks/useBookingForm";
import { formatEventFromTime } from "@calcom/features/bookings/Booker/utils/dates";
import {
  LEGAL_DOCUMENT_VERSION,
  legalLanguage,
  readAcknowledgementDraft,
  stageBookingAcknowledgement,
  writeAcknowledgementDraft,
} from "@calcom/features/bookings/lib/legal/bookingAcknowledgement";
import type { BookerEvent } from "@calcom/features/bookings/types";
import ServerTrans from "@calcom/lib/components/ServerTrans";
import { ErrorCode } from "@calcom/lib/errorCodes";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import type { TimeFormat } from "@calcom/lib/timeFormat";
import { Alert } from "@calcom/ui/components/alert";
import { Button } from "@calcom/ui/components/button";
import { EmptyScreen } from "@calcom/ui/components/empty-screen";
import { Form } from "@calcom/ui/components/form";
import type { TFunction } from "i18next";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useEffect, useMemo, useState } from "react";
import type { FieldError } from "react-hook-form";
import type { IUseBookingErrors, IUseBookingLoadingStates } from "../../hooks/useBookings";
import { browserConsentFixture } from "../../lib/browserConsentFixture";
import { isFirstVisitConsentStagingClient } from "../../lib/firstVisitConsentStaging";
import { peekStagingConsentReceipt } from "../../lib/stagingConsentReceipt";
import { createStagingConsentTransport } from "../../lib/stagingConsentTransport";
import { BookingFields } from "./BookingFields";
import type { FixtureSignature, FixtureVerification } from "./FirstVisitConsentPreview";
import { FirstVisitConsentPreview, firstVisitCopy } from "./FirstVisitConsentPreview";
import { FormSkeleton } from "./Skeleton";

type BookEventFormProps = {
  onCancel?: () => void;
  onSubmit: () => void;
  /** Optional local-only hook for an isolated consent archive test. */
  onFixtureConfirm?: (signature: FixtureSignature) => void;
  /** End-to-end test transport only, never populated in the live booking flow. */
  fixtureTransport?: FixtureVerification & {
    archiveAndConfirm: (signature: FixtureSignature) => Promise<void>;
    tryReusePrior?: () => Promise<boolean>;
  };
  errorRef: React.RefObject<HTMLDivElement>;
  errors: UseBookingFormReturnType["errors"] & IUseBookingErrors;
  loadingStates: IUseBookingLoadingStates;
  bookingForm: UseBookingFormReturnType["bookingForm"];
  renderConfirmNotVerifyEmailButtonCond: boolean;
  extraOptions: Record<string, string | string[]>;
  isPlatform?: boolean;
  isVerificationCodeSending: boolean;
  isTimeslotUnavailable: boolean;
  shouldRenderCaptcha?: boolean;
  confirmButtonDisabled?: boolean;
  classNames?: {
    confirmButton?: string;
    backButton?: string;
  };
  timeslot: string | null;
};

export const BookEventForm = ({
  onCancel,
  eventQuery,
  onSubmit,
  onFixtureConfirm,
  fixtureTransport,
  errorRef,
  errors,
  loadingStates,
  renderConfirmNotVerifyEmailButtonCond,
  bookingForm,
  extraOptions,
  isVerificationCodeSending,
  isTimeslotUnavailable,
  shouldRenderCaptcha,
  confirmButtonDisabled,
  classNames,
  timeslot,
}: Omit<BookEventFormProps, "event"> & {
  eventQuery: {
    isError: boolean;
    isPending: boolean;
    data?: Pick<BookerEvent, "price" | "currency" | "metadata" | "bookingFields" | "locations"> | null;
  };
}) => {
  const eventType = eventQuery.data;
  const setFormValues = useBookerStoreContext((state) => state.setFormValues);
  const bookingData = useBookerStoreContext((state) => state.bookingData);
  const rescheduleUid = useBookerStoreContext((state) => state.rescheduleUid);
  const username = useBookerStoreContext((state) => state.username);
  const eventId = useBookerStoreContext((state) => state.eventId);
  const { timeFormat, timezone } = useBookerTime();

  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewSigned, setPreviewSigned] = useState(false);
  const [previewResult, setPreviewResult] = useState("");
  const [responseVercelIdHeader] = useState<string | null>(null);
  const slotKey = timeslot ?? "";
  const storedDraft = readAcknowledgementDraft(slotKey);
  const [termsAccepted, setTermsAccepted] = useState(storedDraft.termsAccepted);
  const [privacyAcknowledged, setPrivacyAcknowledged] = useState(storedDraft.privacyAcknowledged);
  const [ackError, setAckError] = useState(false);
  const { data: session, status: sessionStatus } = useSession();
  const isPracticeAdmin = session?.user?.role === "ADMIN";
  const { t, i18n } = useLocale();
  const legalLang = legalLanguage(i18n.language);

  useEffect(() => {
    const next = readAcknowledgementDraft(slotKey);
    setTermsAccepted(next.termsAccepted);
    setPrivacyAcknowledged(next.privacyAcknowledged);
    setAckError(false);
  }, [slotKey]);

  const isPaidEvent = useMemo(() => {
    if (!eventType?.price) return false;
    const paymentAppData = getPaymentAppData(eventType);
    return eventType?.price > 0 && !Number.isNaN(paymentAppData.price) && paymentAppData.price > 0;
  }, [eventType]);

  const paymentCurrency = useMemo(() => {
    if (!eventType) return "USD";
    return getPaymentAppData(eventType)?.currency || "USD";
  }, [eventType]);

  if (eventQuery.isError) return <Alert severity="warning" message={t("error_booking_event")} />;
  if (eventQuery.isPending || !eventQuery.data) return <FormSkeleton />;
  if (!timeslot)
    return (
      <EmptyScreen
        headline={t("timeslot_missing_title")}
        description={t("timeslot_missing_description")}
        Icon="calendar"
        buttonText={t("timeslot_missing_cta")}
        buttonOnClick={onCancel}
      />
    );

  if (!eventType) {
    console.warn("No event type found for event", extraOptions);
    return <Alert severity="warning" message={t("error_booking_event")} />;
  }

  const watchedCfToken = bookingForm.watch("cfToken");
  const isConsentPreview =
    process.env.NODE_ENV === "development" &&
    process.env.NEXT_PUBLIC_FIRST_VISIT_MODAL_PREVIEW === "1" &&
    !rescheduleUid &&
    bookingForm.getValues("responses.email") === "consent-fixture@example.invalid";
  const isConsentStaging = isFirstVisitConsentStagingClient() && !rescheduleUid;
  const activeFixtureTransport =
    fixtureTransport ??
    (isConsentPreview && process.env.NEXT_PUBLIC_FIRST_VISIT_PREVIEW_TRANSPORT === "1"
      ? browserConsentFixture
      : isConsentStaging
        ? createStagingConsentTransport(() => {
            const values = bookingForm.getValues();
            const start = timeslot || "";
            const responses =
              values.responses && typeof values.responses === "object"
                ? (values.responses as {
                    email?: unknown;
                    name?: string | { firstName?: string; lastName?: string };
                  })
                : undefined;
            const nameValue = responses?.name;
            const name =
              typeof nameValue === "string"
                ? nameValue
                : nameValue && typeof nameValue === "object"
                  ? `${nameValue.firstName || ""} ${nameValue.lastName || ""}`.trim()
                  : "";
            return {
              eventTypeId: Number(eventId || 0),
              start,
              responses: {
                email: String(responses?.email || ""),
                name,
              },
            };
          })
        : undefined);

  return (
    <div className="flex flex-col h-full">
      <Form
        className="flex flex-col h-full"
        onChange={() => {
          // Form data is saved in store. This way when user navigates back to
          // still change the timeslot, and comes back to the form, all their values
          // still exist. This gets cleared when the form is submitted.
          const values = bookingForm.getValues();
          setFormValues(values);
        }}
        form={bookingForm}
        handleSubmit={() => {
          if (sessionStatus === "loading") return;
          if (!isPracticeAdmin) {
            if (!termsAccepted || !privacyAcknowledged) {
              setAckError(true);
              return;
            }
            stageBookingAcknowledgement({
              termsAccepted: true,
              privacyAcknowledged: true,
              language: legalLang,
              termsVersion: LEGAL_DOCUMENT_VERSION,
              privacyVersion: LEGAL_DOCUMENT_VERSION,
            });
          }
          // Local visual review only. The reserved address is never submitted by this preview.
          if (
            process.env.NODE_ENV === "development" &&
            process.env.NEXT_PUBLIC_FIRST_VISIT_MODAL_PREVIEW === "1" &&
            !rescheduleUid &&
            bookingForm.getValues("responses.email") === "consent-fixture@example.invalid"
          ) {
            if (previewSigned) {
              setPreviewResult(firstVisitCopy(i18n.language).repeat);
            } else {
              setPreviewOpen(true);
            }
            return;
          }
          // Private staging / live: skip modal only with a fresh receipt for this attempt,
          // or when Physio still holds a prior signature for this email+version.
          // Never trust previewSigned alone — discard/rebook must re-check.
          if (isConsentStaging) {
            if (peekStagingConsentReceipt()) {
              onSubmit();
              return;
            }
            const maybeReuse = activeFixtureTransport
              ? (activeFixtureTransport as unknown as { tryReusePrior?: () => Promise<boolean> })
                  .tryReusePrior
              : undefined;
            const tryReuse = typeof maybeReuse === "function" ? maybeReuse : null;
            if (tryReuse) {
              void tryReuse().then((reused) => {
                if (reused) {
                  setPreviewSigned(true);
                  onSubmit();
                  return;
                }
                setPreviewSigned(false);
                setPreviewOpen(true);
              });
              return;
            }
            setPreviewOpen(true);
            return;
          }
          onSubmit();
        }}
        noValidate>
        <BookingFields
          isDynamicGroupBooking={!!(username && username.indexOf("+") > -1)}
          fields={eventType.bookingFields}
          locations={eventType.locations}
          rescheduleUid={rescheduleUid || undefined}
          bookingData={bookingData}
          isPaidEvent={isPaidEvent}
          paymentCurrency={paymentCurrency}
        />
        {errors.hasFormErrors || errors.hasDataErrors ? (
          <div data-testid="booking-fail">
            <Alert
              ref={errorRef}
              className="my-2"
              severity="info"
              title={rescheduleUid ? t("reschedule_fail") : t("booking_fail")}
              message={getError({
                globalError: errors.formErrors,
                dataError: errors.dataErrors,
                t,
                responseVercelIdHeader,
                timeFormat,
                timezone,
                language: i18n.language,
              })}
            />
          </div>
        ) : isTimeslotUnavailable ? (
          <div data-testid="slot-not-allowed-to-book">
            <Alert
              severity="info"
              title={t("unavailable_timeslot_title")}
              message={
                <ServerTrans
                  t={t}
                  i18nKey="timeslot_unavailable_book_a_new_time"
                  components={[
                    <button
                      key="please-select-a-new-time-button"
                      type="button"
                      className="underline"
                      onClick={onCancel}>
                      Please select a new time
                    </button>,
                  ]}
                />
              }
            />
          </div>
        ) : null}

        {isPracticeAdmin ? (
          <p className="my-4 text-sm leading-6 text-default" data-testid="admin-booking-legal-notice">
            {t("admin_booking_legal_notice")}
          </p>
        ) : (
        <fieldset className="my-4 w-full space-y-3 text-sm text-default">
          <legend className="mb-2 text-sm font-medium text-emphasis">
            {t("legal_acknowledgement_legend")}
          </legend>
          <div className="flex items-start gap-3">
            <input
              id="booking-terms-acknowledgement"
              data-testid="booking-terms-acknowledgement"
              className="mt-1 h-4 w-4 shrink-0"
              type="checkbox"
              checked={termsAccepted}
              onChange={(event) => {
                const checked = event.target.checked;
                setTermsAccepted(checked);
                writeAcknowledgementDraft(slotKey, { termsAccepted: checked, privacyAcknowledged });
                if (checked && privacyAcknowledged) setAckError(false);
              }}
            />
            <label htmlFor="booking-terms-acknowledgement" className="leading-6">
              {t("booking_terms_agree_prefix")}{" "}
              <Link
                className="text-emphasis underline"
                href={`/booking-terms?lang=${legalLang}`}
                target="_blank"
                rel="noopener noreferrer">
                {t("booking_terms_document")}
              </Link>
              .
            </label>
          </div>
          <div className="flex items-start gap-3">
            <input
              id="privacy-acknowledgement"
              data-testid="privacy-acknowledgement"
              className="mt-1 h-4 w-4 shrink-0"
              type="checkbox"
              checked={privacyAcknowledged}
              onChange={(event) => {
                const checked = event.target.checked;
                setPrivacyAcknowledged(checked);
                writeAcknowledgementDraft(slotKey, { termsAccepted, privacyAcknowledged: checked });
                if (checked && termsAccepted) setAckError(false);
              }}
            />
            <label htmlFor="privacy-acknowledgement" className="leading-6">
              {t("privacy_ack_prefix")}{" "}
              <Link
                className="text-emphasis underline"
                href={`/privacy?lang=${legalLang}`}
                target="_blank"
                rel="noopener noreferrer">
                {t("privacy_policy_document")}
              </Link>
              .
            </label>
          </div>
          {ackError ? (
            <p role="alert" className="text-sm text-red-700">
              {t("legal_acknowledgement_required")}
            </p>
          ) : null}
          <p className="text-xs leading-5 text-subtle">
            <ServerTrans
              t={t}
              i18nKey="booking_privacy_notice"
              components={[
                <Link
                  key="privacy"
                  className="text-emphasis underline"
                  href={`/privacy?lang=${legalLang}`}
                  target="_blank"
                  rel="noopener noreferrer"
                />,
              ]}
            />
          </p>
        </fieldset>
        )}
        <div className="flex justify-end mt-auto space-x-2 modalsticky rtl:space-x-reverse">
          {!!onCancel && (
            <Button
              color="minimal"
              type="button"
              onClick={onCancel}
              data-testid="back"
              className={classNames?.backButton}>
              {t("back")}
            </Button>
          )}

          <Button
            type="submit"
            color="primary"
            disabled={
              (!!shouldRenderCaptcha && !watchedCfToken) || isTimeslotUnavailable || confirmButtonDisabled
            }
            loading={
              loadingStates.creatingBooking ||
              loadingStates.creatingRecurringBooking ||
              isVerificationCodeSending
            }
            className={classNames?.confirmButton}
            data-testid={rescheduleUid && bookingData ? "confirm-reschedule-button" : "confirm-book-button"}>
            {rescheduleUid && bookingData
              ? t("reschedule")
              : renderConfirmNotVerifyEmailButtonCond
                ? isPaidEvent
                  ? t("pay_and_book")
                  : t("confirm")
                : t("verify_email_button")}
          </Button>
        </div>
      </Form>
      {previewResult && (
        <p className="text-subtle mt-3 text-sm" role="status">
          {previewResult}
        </p>
      )}
      {previewOpen && (isConsentPreview || isConsentStaging) && (
        <FirstVisitConsentPreview
          key={activeFixtureTransport ? "verified-fixture" : "visual-fixture"}
          verification={
            isConsentPreview || process.env.NEXT_PUBLIC_CONSENT_STAGING_VERIFY === "1"
              ? activeFixtureTransport
              : undefined
          }
          locale={i18n.language}
          onClose={() => setPreviewOpen(false)}
          onSigned={(signature) => {
            const done = () => {
              setPreviewOpen(false);
              setPreviewSigned(true);
              setPreviewResult(firstVisitCopy(i18n.language).complete);
              if (isConsentStaging) onSubmit();
            };
            if (activeFixtureTransport) {
              if (isConsentStaging) {
                return activeFixtureTransport.archiveAndConfirm(signature).then(done, () => {
                  setPreviewSigned(false);
                  setPreviewResult("");
                });
              }
              if (
                process.env.NODE_ENV !== "development" ||
                process.env.NEXT_PUBLIC_FIRST_VISIT_MODAL_PREVIEW !== "1"
              ) {
                return Promise.reject(new Error("Fixture transport disabled"));
              }
              return activeFixtureTransport.archiveAndConfirm(signature).then(done);
            }
            if (
              process.env.NODE_ENV === "development" &&
              process.env.NEXT_PUBLIC_FIRST_VISIT_MODAL_PREVIEW === "1"
            ) {
              onFixtureConfirm?.(signature);
            }
            done();
          }}
        />
      )}
    </div>
  );
};

const getError = ({
  globalError,
  dataError,
  t,
  responseVercelIdHeader,
  timeFormat,
  timezone,
  language,
}: {
  globalError: FieldError | undefined;
  // It feels like an implementation detail to reimplement the types of useMutation here.
  // Since they don't matter for this function, I'd rather disable them then giving you
  // the cognitive overload of thinking to update them here when anything changes.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  dataError: any;
  t: TFunction;
  responseVercelIdHeader: string | null;
  timeFormat: TimeFormat;
  timezone: string;
  language: string;
}) => {
  if (globalError) return globalError?.message;

  const error = dataError;

  let date = "";
  let count = 0;

  if (error.message === ErrorCode.BookerLimitExceededReschedule) {
    const formattedDate = formatEventFromTime({
      date: error.data.startTime,
      timeFormat,
      timeZone: timezone,
      language,
    });
    date = `${formattedDate.date} ${formattedDate.time}`;
  }

  if (error.message === ErrorCode.BookerLimitExceeded && error.data?.count) {
    count = error.data.count;
  }

  const messageKey =
    error.message === ErrorCode.BookerLimitExceeded ? "booker_upcoming_limit_reached" : error.message;

  return error?.message ? (
    <>
      {responseVercelIdHeader ?? ""} {t(messageKey, { date, count })}
      {error.data?.traceId && (
        <div className="mt-2 text-xs text-subtle">
          <span className="font-medium">{t("trace_reference_id")}:</span>
          <code className="ml-1 font-mono break-all select-all">{error.data.traceId}</code>
        </div>
      )}
    </>
  ) : (
    <>{t("can_you_try_again")}</>
  );
};
