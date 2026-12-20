import { DefaultEventLocationTypeEnum } from "@calcom/app-store/locations";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import { Input, Label } from "@calcom/ui/components/form";
import { useFormContext } from "react-hook-form";

export function VisitFloorDoorField({ readOnly }: { readOnly?: boolean }): JSX.Element | null {
  const { t } = useLocale();
  const { watch, setValue } = useFormContext();
  const location = watch("responses.location");
  const floorDoor = watch("responses.floorDoor");

  if (!location || typeof location !== "object" || !("value" in location)) return null;
  if (location.value !== DefaultEventLocationTypeEnum.AttendeeInPerson) return null;

  return (
    <div className="mb-4" data-testid="visit-floor-door-field">
      <Label htmlFor="visit-floor-door">{t("visit_floor_door")}</Label>
      <Input
        id="visit-floor-door"
        name="floorDoor"
        autoComplete="address-line2"
        placeholder={t("visit_floor_door_placeholder")}
        value={typeof floorDoor === "string" ? floorDoor : ""}
        disabled={readOnly}
        onChange={(event) => {
          setValue("responses.floorDoor", event.target.value, { shouldDirty: true });
        }}
      />
    </div>
  );
}
