import { TomorrowPage, tomorrowMetadata } from "@/lib/site-pages";

// Cache the rendered page and refresh it every 5 minutes (ISR). Filters in the
// query string (?when=, ?free=, ?category=, ?event=) are applied in the browser.
export const revalidate = 300;

// German "tomorrow" page
export const metadata = tomorrowMetadata("de");

export default function Page() {
  return <TomorrowPage lang="de" />;
}
