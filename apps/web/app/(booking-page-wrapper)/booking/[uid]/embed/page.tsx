import { BookingLinkLocaleProvider } from "@calcom/web/modules/bookings/lib/BookingLinkLocaleProvider";
import { resolveBookingLinkLanguage } from "@calcom/web/modules/bookings/lib/bookingLinkLanguage";
import { buildLegacyCtx } from "@lib/buildLegacyCtx";
import type { PageProps as ServerPageProps } from "app/_types";
import withEmbedSsrAppDir from "app/WithEmbedSSR";
import { cookies, headers } from "next/headers";
import OldPage from "~/bookings/views/bookings-single-view";
import {
  type PageProps as ClientPageProps,
  getServerSideProps,
} from "~/bookings/views/bookings-single-view.getServerSideProps";

export const metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

const getEmbedData = withEmbedSsrAppDir<ClientPageProps>(getServerSideProps);

const ServerPage = async ({ params, searchParams }: ServerPageProps) => {
  const context = buildLegacyCtx(await headers(), await cookies(), await params, await searchParams);
  const props = await getEmbedData(context);

  const resolvedSearchParams = await searchParams;
  const locale = resolveBookingLinkLanguage({
    queryLang: resolvedSearchParams.lang,
    slug: props.eventType?.slug,
    interfaceLanguage: props.eventType?.interfaceLanguage,
  });

  return BookingLinkLocaleProvider({
    locale,
    children: <OldPage {...props} />,
  });
};

export default ServerPage;
