import type { PageProps } from "app/_types";
import type { Metadata } from "next";
import { LegalDocumentView } from "~/legal/LegalDocumentView";

export const metadata: Metadata = { title: "Legal notice · Haim Physio" };

export default async function LegalNoticePage({ searchParams }: PageProps) {
  const params = await searchParams;
  const lang = typeof params.lang === "string" ? params.lang : undefined;
  return <LegalDocumentView kind="LEGAL_NOTICE" lang={lang} />;
}
