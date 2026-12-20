import { bookingLinkThemeScript } from "../lib/bookingLinkTheme";

export function BookingLinkThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: bookingLinkThemeScript }} />;
}
