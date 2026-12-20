import type { PageProps } from "app/_types";
import type { Metadata } from "next";
import { LegalDocumentView } from "~/legal/LegalDocumentView";

export const metadata: Metadata = { title: "Privacy Policy · Haim Physio" };

export default async function PrivacyPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const lang = typeof params.lang === "string" ? params.lang : undefined;
  return <LegalDocumentView kind="PRIVACY" lang={lang} />;
}
