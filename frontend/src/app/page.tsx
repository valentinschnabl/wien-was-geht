import EventMap from "@/components/EventMap";
import {
  getInitialEvents,
  generateEventJsonLd,
  siteUrl,
} from "@/lib/events";
import { serializeJsonLd } from "@/lib/json-ld";

// Cache the rendered page and refresh it every 5 minutes (ISR). Filters in the
// query string (?when=, ?free=, ?category=, ?lang=, ?event=) are applied in the
// browser by EventMap, so the server never needs to read them.
export const revalidate = 300;

export default async function Home() {
  const initialEvents = await getInitialEvents();
  // Shared with the browser so its first render matches this (cached) HTML
  const renderedAt = new Date().toISOString();
  const eventJsonLd = generateEventJsonLd(initialEvents, siteUrl);

  return (
    <main className="main-wrapper">
      {eventJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(eventJsonLd) }}
        />
      )}

      <EventMap initialEvents={initialEvents} renderedAt={renderedAt} />
    </main>
  );
}
