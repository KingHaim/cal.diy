import type { LocationObject } from "@calcom/app-store/locations";
import { DefaultEventLocationTypeEnum, getOrganizerInputLocationTypes } from "@calcom/app-store/locations";
import type { GetBookingType } from "@calcom/features/bookings/lib/get-booking";
import getLocationOptionsForSelect from "@calcom/features/bookings/lib/getLocationOptionsForSelect";
import { fieldsThatSupportLabelAsSafeHtml } from "@calcom/features/form-builder/fieldsThatSupportLabelAsSafeHtml";
import { fieldTypesConfigMap } from "@calcom/features/form-builder/fieldTypes";
import { preprocessNameFieldDataWithVariant } from "@calcom/features/form-builder/utils";
import { SystemField } from "@calcom/lib/bookings/SystemField";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import { markdownToSafeHTML } from "@calcom/lib/markdownToSafeHTML";
import type { RouterOutputs } from "@calcom/trpc/react";
import { FormBuilderField } from "@calcom/web/modules/form-builder/components/FormBuilderField";
import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useFormContext } from "react-hook-form";
import { z } from "zod";
import { isGenericContactPhoneLabel } from "../../lib/bookingLinkLanguage";
import { patientContactPhoneField } from "../../lib/pastPatients";
import {
  clearRememberedBookingContact,
  isBlankRememberedPhone,
  readRememberedBookingContact,
} from "../../lib/rememberedBookingContact";
import { PastPatientPicker, PatientBookingContext } from "./PastPatientPicker";
import { VisitFloorDoorField } from "./VisitFloorDoorField";

type TouchedFields = {
  responses?: Record<string, boolean>;
};

type Fields = NonNullable<RouterOutputs["viewer"]["public"]["event"]>["bookingFields"];
const PhoneLocationSchema = z.object({
  value: z.literal(DefaultEventLocationTypeEnum.Phone),
  optionValue: z.string().optional(),
});
export const BookingFields = ({
  fields,
  locations,
  rescheduleUid,
  isDynamicGroupBooking,
  bookingData,
  isPaidEvent,
  paymentCurrency = "USD",
}: {
  fields: Fields;
  locations: LocationObject[];
  rescheduleUid?: string;
  bookingData?: GetBookingType | null;
  isDynamicGroupBooking: boolean;
  isPaidEvent?: boolean;
  paymentCurrency?: string;
}) => {
  const { t, i18n } = useLocale();
  const { watch, setValue, getValues, formState } = useFormContext();
  const allowPatientPicker = useContext(PatientBookingContext);
  const [patientPhoneSelection, setPatientPhoneSelection] = useState(0);
  const [rememberedCleared, setRememberedCleared] = useState(false);
  const watchedEmail = watch("responses.email");
  const watchedName = watch("responses.name");
  const locationResponse = watch("responses.location");
  const currentView = rescheduleUid ? "reschedule" : "";
  // Identify all phone fields (except location field)
  const otherPhoneFieldNames = useMemo(
    () => fields.filter((f) => f.type === "phone" && f.name !== SystemField.Enum.location).map((f) => f.name),
    [fields]
  );

  // Track last synced value to avoid redundant updates
  const lastSyncedPhoneRef = useRef<string | null>(null);

  useEffect(() => {
    if (rescheduleUid || allowPatientPicker || rememberedCleared) return;
    const remembered = readRememberedBookingContact();
    if (!remembered) return;

    const currentName = getValues("responses.name");
    const currentFirstName =
      currentName && typeof currentName === "object" && "firstName" in currentName
        ? String(currentName.firstName || "")
        : "";
    const currentLastName =
      currentName && typeof currentName === "object" && "lastName" in currentName
        ? String(currentName.lastName || "")
        : "";
    const currentEmail = String(getValues("responses.email") || "");
    const currentAddress = getValues("responses.location");
    const currentAddressValue =
      currentAddress && typeof currentAddress === "object" && "optionValue" in currentAddress
        ? String(currentAddress.optionValue || "")
        : "";
    const phoneField = patientContactPhoneField(fields);
    const currentPhone = phoneField ? getValues(`responses.${phoneField.name}`) : "";
    const formLooksEmpty =
      !currentFirstName.trim() &&
      !currentLastName.trim() &&
      !currentEmail.trim() &&
      !currentAddressValue.trim() &&
      isBlankRememberedPhone(currentPhone);
    if (!formLooksEmpty) return;

    setValue("responses.name", { firstName: remembered.firstName, lastName: remembered.lastName });
    setValue("responses.email", remembered.email);
    if (phoneField) setValue(`responses.${phoneField.name}`, remembered.phone);
    if (locations.some((location) => location.type === DefaultEventLocationTypeEnum.AttendeeInPerson)) {
      setValue("responses.location", {
        value: DefaultEventLocationTypeEnum.AttendeeInPerson,
        optionValue: remembered.address,
      });
    }
    if (remembered.floorDoor) setValue("responses.floorDoor", remembered.floorDoor);
    setPatientPhoneSelection((selection) => selection + 1);
  }, [
    allowPatientPicker,
    fields,
    getValues,
    locations,
    rememberedCleared,
    rescheduleUid,
    setValue,
    watchedEmail,
    watchedName,
  ]);

  // Event-driven sync function
  const syncPhoneFields = (locationValue: unknown) => {
    const parsed = PhoneLocationSchema.safeParse(locationValue);
    if (!parsed.success) return;
    const { optionValue } = parsed.data;
    const phone = (optionValue ?? "").trim();

    // Skip if empty or same as last sync (avoid redundant updates during typing)
    if (!phone || phone === lastSyncedPhoneRef.current) return;

    // Copy phone to other phone fields (only if user hasn't manually touched them)
    otherPhoneFieldNames.forEach((name) => {
      const targetTouched = !!(formState.touchedFields as TouchedFields)?.responses?.[name];

      if (!targetTouched) {
        setValue(`responses.${name}`, phone, {
          shouldDirty: false,
          shouldValidate: false,
        });
      }
    });

    lastSyncedPhoneRef.current = phone;
  };

  const getPriceFormattedLabel = (label: string, price: number) =>
    `${label} (${Intl.NumberFormat(i18n.language, {
      style: "currency",
      currency: paymentCurrency,
    }).format(price)})`;

  const getFieldWithDirectPricing = (field: Fields[number]) => {
    if (!fieldTypesConfigMap[field.type]?.supportsPricing || !field.label || !field.price) {
      return field;
    }

    const price = typeof field.price === "string" ? parseFloat(field.price) : field.price;
    const label = getPriceFormattedLabel(field.label, price);

    return {
      ...field,
      label,
      ...(fieldsThatSupportLabelAsSafeHtml.includes(field.type) && field.labelAsSafeHtml
        ? { labelAsSafeHtml: markdownToSafeHTML(label) }
        : { labelAsSafeHtml: undefined }),
    };
  };

  const getFieldWithOptionLevelPrices = (field: Fields[number]) => {
    if (!fieldTypesConfigMap[field.type]?.optionsSupportPricing || !field.options) return field;

    return {
      ...field,
      options: field.options.map((opt) => {
        const option = opt as { value: string; label: string; price?: number };
        const optionPrice = option.price;

        // Only add price to label if there's a price
        if (!optionPrice) return option;

        return {
          ...option,
          label: getPriceFormattedLabel(option.label, optionPrice),
        };
      }),
    };
  };

  const clearRememberedContact = () => {
    setRememberedCleared(true);
    clearRememberedBookingContact();
    setValue("responses.name", { firstName: "", lastName: "" });
    setValue("responses.email", "");
    const phoneField = patientContactPhoneField(fields);
    if (phoneField) setValue(`responses.${phoneField.name}`, "");
    if (locations.some((location) => location.type === DefaultEventLocationTypeEnum.AttendeeInPerson)) {
      setValue("responses.location", {
        value: DefaultEventLocationTypeEnum.AttendeeInPerson,
        optionValue: "",
      });
    }
    setValue("responses.floorDoor", "");
    setPatientPhoneSelection((selection) => selection + 1);
  };

  const rememberedContact =
    rememberedCleared || rescheduleUid || allowPatientPicker || typeof window === "undefined"
      ? null
      : readRememberedBookingContact();
  const currentRememberedName = watchedName;
  const currentRememberedFirstName =
    currentRememberedName && typeof currentRememberedName === "object" && "firstName" in currentRememberedName
      ? String(currentRememberedName.firstName || "").trim()
      : "";
  const currentRememberedLastName =
    currentRememberedName && typeof currentRememberedName === "object" && "lastName" in currentRememberedName
      ? String(currentRememberedName.lastName || "").trim()
      : "";
  const showRememberedContact = Boolean(
    rememberedContact &&
      currentRememberedFirstName === rememberedContact.firstName &&
      currentRememberedLastName === rememberedContact.lastName &&
      String(watchedEmail || "").trim() === rememberedContact.email
  );

  return (
    // TODO: It might make sense to extract this logic into BookingFields config, that would allow to quickly configure system fields and their editability in fresh booking and reschedule booking view
    // The logic here intends to make modifications to booking fields based on the way we want to specifically show Booking Form
    <div>
      {showRememberedContact && !rescheduleUid && !allowPatientPicker ? (
        <div className="mb-4 text-default text-sm">
          <p>{t("remembered_booking_contact")}</p>
          <button type="button" className="mt-1 underline" onClick={clearRememberedContact}>
            {t("clear_remembered_booking_contact")}
          </button>
        </div>
      ) : null}
      {allowPatientPicker && !rescheduleUid && !isDynamicGroupBooking && (
        <PastPatientPicker
          onSelect={(patient) => {
            const nameField = fields.find((field) => field.name === SystemField.Enum.name);
            const variant = nameField?.variant === "firstAndLastName" ? "firstAndLastName" : "fullName";
            setValue("responses.name", preprocessNameFieldDataWithVariant(variant, patient.name), {
              shouldDirty: true,
            });
            setValue("responses.email", patient.email, { shouldDirty: true });
            const phoneField = patientContactPhoneField(
              fields.filter(
                (field) =>
                  !field.hidden &&
                  field.editable !== "user-readonly" &&
                  (!field.views || field.views.some((view) => view.id === currentView))
              )
            );
            if (phoneField) {
              // Clear the previous selection's number when this patient has no saved number.
              setValue(`responses.${phoneField.name}`, patient.phoneNumber || "", { shouldDirty: true });
              // Reinitialize the phone widget from the form value when switching patients.
              // It maintains its own country and formatted text alongside the form value.
              setPatientPhoneSelection((selection) => selection + 1);
            }
            if (
              locations.some((location) => location.type === DefaultEventLocationTypeEnum.AttendeeInPerson)
            ) {
              setValue(
                "responses.location",
                { value: DefaultEventLocationTypeEnum.AttendeeInPerson, optionValue: patient.address },
                { shouldDirty: true }
              );
            }
          }}
        />
      )}
      {fields.map((originalField, index) => {
        const field =
          originalField.type === "phone" && isGenericContactPhoneLabel(originalField.label)
            ? { ...originalField, label: t("visit_phone_number") }
            : originalField;
        // During reschedule by default all system fields are readOnly. Make them editable on case by case basis.
        // Allowing a system field to be edited might require sending emails to attendees, so we need to be careful
        const rescheduleReadOnly =
          (field.editable === "system" || field.editable === "system-but-optional") &&
          !!rescheduleUid &&
          bookingData !== null;

        const bookingReadOnly = field.editable === "user-readonly";

        let readOnly = bookingReadOnly || rescheduleReadOnly;

        const hidden = !!field.hidden;
        const fieldViews = field.views;

        if (fieldViews && !fieldViews.find((view) => view.id === currentView)) {
          return null;
        }

        if (field.name === SystemField.Enum.rescheduleReason) {
          if (bookingData === null) {
            return null;
          }
          // rescheduleReason is a reschedule specific field and thus should be editable during reschedule
          readOnly = false;
        }

        if (field.name === SystemField.Enum.smsReminderNumber) {
          // `smsReminderNumber` and location.optionValue when location.value===phone are the same data point. We should solve it in a better way in the Form Builder itself.
          // I think we should have a way to connect 2 fields together and have them share the same value in Form Builder
          if (locationResponse?.value === "phone") {
            setValue(`responses.${SystemField.Enum.smsReminderNumber}`, locationResponse?.optionValue);
            // Just don't render the field now, as the value is already connected to attendee phone location
            return null;
          }
          // `smsReminderNumber` can be edited during reschedule even though it's a system field
          readOnly = false;
        }

        if (field.name === SystemField.Enum.guests) {
          return null;
        }

        if (field.name === "consent") {
          return null;
        }

        // We don't show `notes` field during reschedule but since it's a query param we better valid if rescheduleUid brought any bookingData
        if (field.name === SystemField.Enum.notes && bookingData !== null) {
          return null;
        }

        if (field.name === SystemField.Enum.location) {
          readOnly = false;
        }

        // Dynamically populate location field options
        if (field.name === SystemField.Enum.location && field.type === "radioInput") {
          if (!field.optionsInputs) {
            throw new Error("radioInput must have optionsInputs");
          }
          const optionsInputs = field.optionsInputs;

          // TODO: Instead of `getLocationOptionsForSelect` options should be retrieved from dataStore[field.getOptionsAt]. It would make it agnostic of the `name` of the field.
          const options = getLocationOptionsForSelect(locations, t);
          options.forEach((option) => {
            const optionInput = optionsInputs[option.value as keyof typeof optionsInputs];
            if (optionInput) {
              optionInput.placeholder = option.inputPlaceholder;
            }
          });
          field.options = options.filter(
            (location): location is NonNullable<(typeof options)[number]> => !!location
          );
        }

        if (field?.options) {
          const organizerInputTypes = getOrganizerInputLocationTypes();
          const organizerInputObj: Record<string, number> = {};

          field.options.forEach((f) => {
            if (f.value in organizerInputObj) {
              organizerInputObj[f.value]++;
            } else {
              organizerInputObj[f.value] = 1;
            }
          });

          field.options = field.options.map((field) => {
            return {
              ...field,
              value:
                organizerInputTypes.includes(field.value) && organizerInputObj[field.value] > 1
                  ? field.label
                  : field.value,
            };
          });
        }

        // Add price display for custom inputs with prices
        let fieldWithPrice = field;

        if (isPaidEvent) {
          // Handle number fields and boolean (single checkbox) fields
          if (fieldTypesConfigMap[field.type]?.supportsPricing) {
            fieldWithPrice = getFieldWithDirectPricing(field);
          }

          // Handle fields with option-level prices (select, multiselect, and checkbox group)
          if (fieldTypesConfigMap[field.type]?.optionsSupportPricing) {
            fieldWithPrice = getFieldWithOptionLevelPrices(fieldWithPrice);
          }
        }

        const isHomeVisitOnly =
          locations.length === 1 && locations[0]?.type === DefaultEventLocationTypeEnum.AttendeeInPerson;
        const visitField =
          field.name === SystemField.Enum.location && isHomeVisitOnly
            ? { ...fieldWithPrice, label: t("visit_street_address"), labelAsSafeHtml: undefined }
            : field.name === SystemField.Enum.notes
              ? {
                  ...fieldWithPrice,
                  label: t("visit_access_notes"),
                  placeholder: t("visit_access_notes_placeholder"),
                  labelAsSafeHtml: undefined,
                }
              : fieldWithPrice;

        const fieldKey =
          field.type === "phone" &&
          field.name !== SystemField.Enum.smsReminderNumber &&
          field.name !== SystemField.Enum.aiAgentCallPhoneNumber
            ? `booking-phone-${field.name}-${patientPhoneSelection}`
            : index;

        const fieldNode = (
          <FormBuilderField
            className="mb-4"
            field={{ ...visitField, hidden }}
            readOnly={readOnly}
            key={field.name === SystemField.Enum.location ? undefined : fieldKey}
            {...(field.name === SystemField.Enum.location && {
              onValueChange: ({ value }) => {
                syncPhoneFields(value);
              },
            })}
          />
        );

        if (field.name === SystemField.Enum.location) {
          return (
            <div key={fieldKey}>
              {fieldNode}
              <VisitFloorDoorField readOnly={readOnly} />
            </div>
          );
        }

        return fieldNode;
      })}
    </div>
  );
};
