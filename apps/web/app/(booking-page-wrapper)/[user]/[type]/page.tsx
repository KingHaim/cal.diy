import { WEBAPP_URL } from "@calcom/lib/constants";
import { BookingLinkLocaleProvider } from "@calcom/web/modules/bookings/lib/BookingLinkLocaleProvider";
import {
  bookingLinkDurationTitle,
  resolveBookingLinkLanguage,
} from "@calcom/web/modules/bookings/lib/bookingLinkLanguage";
import { buildLegacyCtx, decodeParams } from "@lib/buildLegacyCtx";
import { getServerSideProps } from "@server/lib/[user]/[type]/getServerSideProps";
import type { PageProps } from "app/_types";
import { generateMeetingMetadata } from "app/_utils";
import { withAppDirSsr } from "app/WithAppDirSsr";
import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import type { PageProps as LegacyPageProps } from "~/users/views/users-type-public-view";
import LegacyPage from "~/users/views/users-type-public-view";

const getData: (ctx: ReturnType<typeof buildLegacyCtx>) => Promise<LegacyPageProps> =
  withAppDirSsr<LegacyPageProps>(getServerSideProps);

const ServerPage = async ({ params, searchParams }: PageProps): Promise<JSX.Element> => {
  const legacyCtx = buildLegacyCtx(await headers(), await cookies(), await params, await searchParams);
  const props = await getData(legacyCtx);

  const resolvedParams = decodeParams(await params);
  const resolvedSearchParams = await searchParams;
  const locale = resolveBookingLinkLanguage({
    queryLang: resolvedSearchParams.lang,
    slug: typeof resolvedParams.type === "string" ? resolvedParams.type : resolvedParams.type?.[0],
    interfaceLanguage: props.eventData?.interfaceLanguage,
  });

  return BookingLinkLocaleProvider({
    locale,
    children: <LegacyPage {...props} />,
  });
};

export const generateMetadata = async ({ params, searchParams }: PageProps): Promise<Metadata> => {
  const legacyCtx = buildLegacyCtx(await headers(), await cookies(), await params, await searchParams);
  const props = await getData(legacyCtx);

  const { booking, isSEOIndexable = true, eventData } = props;
  const rescheduleUid = booking?.uid;
  const profileName = eventData?.profile?.name ?? "";
  const resolvedSearchParams = await searchParams;
  const decodedParams = decodeParams(await params);
  const slug = typeof decodedParams.type === "string" ? decodedParams.type : decodedParams.type?.[0];
  const locale = resolveBookingLinkLanguage({
    queryLang: resolvedSearchParams.lang,
    slug,
    interfaceLanguage: eventData?.interfaceLanguage,
  });
  const title = bookingLinkDurationTitle(slug, locale) ?? eventData?.title ?? "";
  const meeting = {
    title,
    profile: { name: profileName, image: eventData?.profile.image },
    users:
      eventData?.subsetOfUsers.map((user) => ({
        name: `${user.name}`,
        username: `${user.username}`,
      })) || [],
  };
  const metadata = await generateMeetingMetadata(
    meeting,
    (t) => `${rescheduleUid && !!booking ? t("reschedule") : ""} ${title} | ${profileName}`,
    (t) => `${rescheduleUid ? t("reschedule") : ""} ${title}`,
    true,
    WEBAPP_URL,
    `/${decodedParams.user}/${decodedParams.type}`
  );

  return {
    ...metadata,
    robots: {
      follow: !(eventData?.hidden || !isSEOIndexable),
      index: !(eventData?.hidden || !isSEOIndexable),
    },
  };
};

export default ServerPage;
