import { BookingLinkLocaleProvider } from "@calcom/web/modules/bookings/lib/BookingLinkLocaleProvider";
import { resolveBookingLinkLanguage } from "@calcom/web/modules/bookings/lib/bookingLinkLanguage";
import { buildLegacyCtx, decodeParams } from "@lib/buildLegacyCtx";
import { getServerSideProps } from "@server/lib/[user]/[type]/getServerSideProps";
import type { PageProps as ServerPageProps } from "app/_types";
import withEmbedSsrAppDir from "app/WithEmbedSSR";
import { cookies, headers } from "next/headers";
import TypePage, { type PageProps as ClientPageProps } from "~/users/views/users-type-public-view";

export const generateMetadata = async () => {
  return {
    robots: {
      follow: false,
      index: false,
    },
  };
};

const getData = withEmbedSsrAppDir<ClientPageProps>(getServerSideProps);

const ServerPage = async ({ params, searchParams }: ServerPageProps) => {
  const context = buildLegacyCtx(await headers(), await cookies(), await params, await searchParams);
  const props = await getData(context);

  const resolvedParams = decodeParams(await params);
  const resolvedSearchParams = await searchParams;
  const locale = resolveBookingLinkLanguage({
    queryLang: resolvedSearchParams.lang,
    slug: typeof resolvedParams.type === "string" ? resolvedParams.type : resolvedParams.type?.[0],
    interfaceLanguage: props.eventData?.interfaceLanguage,
  });

  return BookingLinkLocaleProvider({
    locale,
    children: <TypePage {...props} />,
  });
};

export default ServerPage;
