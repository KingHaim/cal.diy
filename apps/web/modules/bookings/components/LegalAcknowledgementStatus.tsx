import { useLocale } from "@calcom/lib/hooks/useLocale";

export type LegalAcknowledgementRow = {
  documentType: string;
  documentVersion: string;
  language: string;
  eventType: string;
  actor: string;
  occurredAt: string;
};

function statusKey(eventType: string | undefined) {
  if (!eventType) return "legal_status_missing";
  if (eventType.endsWith("_PENDING")) return "legal_status_pending";
  if (eventType === "TERMS_ACCEPTED" || eventType === "PRIVACY_ACKNOWLEDGED") return "legal_status_accepted";
  return "legal_status_missing";
}

/** Host-only summary. It does not include document text, signatures or clinical files. */
export function LegalAcknowledgementStatus({ rows }: { rows: LegalAcknowledgementRow[] }) {
  const { t } = useLocale();
  const terms = rows.find((row) => row.documentType === "TERMS");
  const privacy = rows.find((row) => row.documentType === "PRIVACY");
  const actor = terms?.actor || privacy?.actor;
  const when = terms?.occurredAt || privacy?.occurredAt;

  return (
    <section className="border-subtle text-default col-span-3 mb-6 border-b pb-6 text-left" data-testid="legal-acknowledgement-status">
      <h4 className="mb-3 text-sm font-medium">{t("legal_status_heading")}</h4>
      <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-subtle">{t("legal_status_terms")}</dt>
          <dd>
            {t(statusKey(terms?.eventType))}
            {terms ? ` · ${terms.documentVersion} · ${terms.language}` : ""}
          </dd>
        </div>
        <div>
          <dt className="text-subtle">{t("legal_status_privacy")}</dt>
          <dd>
            {t(statusKey(privacy?.eventType))}
            {privacy ? ` · ${privacy.documentVersion} · ${privacy.language}` : ""}
          </dd>
        </div>
        <div>
          <dt className="text-subtle">{t("legal_status_recorded_as")}</dt>
          <dd>
            {actor === "ADMINISTRATOR" ? t("legal_status_actor_administrator") : actor === "PATIENT" ? t("legal_status_actor_patient") : t("legal_status_missing")}
          </dd>
        </div>
        <div>
          <dt className="text-subtle">{t("legal_status_accepted")}</dt>
          <dd>{when ? new Date(when).toISOString().replace("T", " ").slice(0, 16) + " UTC" : t("legal_status_missing")}</dd>
        </div>
      </dl>
    </section>
  );
}
