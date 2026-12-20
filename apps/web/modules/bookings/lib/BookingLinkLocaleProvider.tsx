import { loadTranslations } from "@calcom/i18n/server";
import { CustomI18nProvider } from "app/CustomI18nProvider";
import type { ReactElement, ReactNode } from "react";
import { BookingLinkHtmlLang } from "../components/BookingLinkHtmlLang";

export async function BookingLinkLocaleProvider({
  locale,
  children,
}: {
  locale: string | null | undefined;
  children: ReactNode;
}): Promise<ReactElement> {
  if (!locale) return <>{children}</>;

  const ns = "common";
  const translations = await loadTranslations(locale, ns);

  return (
    <CustomI18nProvider translations={translations} locale={locale} ns={ns}>
      <BookingLinkHtmlLang locale={locale} />
      {children}
    </CustomI18nProvider>
  );
}
