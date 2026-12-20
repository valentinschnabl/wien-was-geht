import { HomePage, homeMetadata } from "@/lib/site-pages";

// Cache the rendered page and refresh it every 5 minutes (ISR). Filters in the
// query string (?when=, ?free=, ?category=, ?event=) are applied in the browser.
export const revalidate = 300;

// English homepage
export const metadata = homeMetadata("en");

export default function Page() {
  return <HomePage lang="en" />;
}
