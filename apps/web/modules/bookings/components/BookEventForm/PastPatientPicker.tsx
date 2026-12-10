"use client";

import { useLocale } from "@calcom/lib/hooks/useLocale";
import { createContext, useEffect, useId, useState } from "react";
import type { PastPatient } from "../../lib/pastPatients";

export const PatientBookingContext = createContext(false);

export function PastPatientPicker({ onSelect }: { onSelect: (patient: PastPatient) => void }) {
  const { t } = useLocale();
  const searchId = useId();
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<{ query: string; patients?: PastPatient[] } | null>(null);
  const term = query.trim();

  useEffect(() => {
    if (term.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch("/api/booking-patients", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: term }),
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) throw new Error("Patient search failed");
        const patients: PastPatient[] = await response.json();
        if (!controller.signal.aborted) setResult({ query: term, patients });
      } catch {
        if (!controller.signal.aborted) setResult({ query: term });
      }
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [term]);

  const current = term.length >= 2 && result?.query === term ? result : null;
  return (
    <fieldset className="border-subtle mb-5 rounded-lg border p-3">
      <legend className="text-emphasis px-1 text-sm font-medium">{t("appointment_existing_patient")}</legend>
      <label className="sr-only" htmlFor={searchId}>
        {t("appointment_patient_search")}
      </label>
      <input
        id={searchId}
        className="border-default bg-default text-emphasis w-full rounded-md border px-3 py-2 text-sm"
        type="search"
        placeholder={t("appointment_patient_search")}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.preventDefault();
        }}
        maxLength={100}
        autoComplete="off"
      />
      <div role="status" className="text-default mt-2 text-sm">
        {term.length >= 2 && !current && t("appointment_patient_searching")}
        {current &&
          (current.patients
            ? !current.patients.length && t("appointment_patient_none")
            : t("appointment_patient_error"))}
      </div>
      {!!current?.patients?.length && (
        <ul className="mt-1 max-h-52 overflow-auto">
          {current.patients.map((patient) => (
            <li key={JSON.stringify([patient.email, patient.name])}>
              <button
                type="button"
                className="hover:bg-muted focus-visible:bg-muted text-emphasis block w-full rounded px-2 py-1 text-start text-sm"
                onClick={() => {
                  onSelect(patient);
                  setQuery("");
                  setResult(null);
                }}>
                {patient.name} · {patient.email}
              </button>
            </li>
          ))}
        </ul>
      )}
    </fieldset>
  );
}
