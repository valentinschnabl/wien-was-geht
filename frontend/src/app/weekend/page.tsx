import type { Metadata } from "next";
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

export const metadata: Metadata = {
  title: "Weekend Events in Vienna — What's on This Weekend?",
  description:
    "What to do this weekend in Vienna? The best live concerts, club parties, flea markets, and culture highlights on the interactive live Vienna map.",
  alternates: {
    canonical: `${siteUrl}/weekend`,
  },
  // With the 48h data window this page cannot show weekend events from Monday to
  // Wednesday, so it duplicates the homepage. Keep it reachable, but out of search.
  robots: {
    index: false,
    follow: true,
  },
  openGraph: {
    title: "Weekend Events in Vienna — What's on This Weekend? | WienWasGeht",
    description:
      "The best events, concerts, parties, and markets this weekend in Vienna on the live map.",
    url: `${siteUrl}/weekend`,
    siteName: "WienWasGeht",
    locale: "de_AT",
    type: "website",
    images: [
      {
        url: `${siteUrl}/og-image.png`,
        width: 1200,
        height: 630,
        alt: "Weekend events in Vienna",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Weekend Events in Vienna — What's on This Weekend? | WienWasGeht",
    description:
      "The best events, concerts, parties, and markets this weekend in Vienna on the live map.",
    images: [`${siteUrl}/og-image.png`],
  },
};

export default async function WeekendPage() {
  const initialEvents = await getInitialEvents();
  // Shared with the browser so its first render matches this (cached) HTML
  const renderedAt = new Date().toISOString();

  const heading = "Events & Highlights This Weekend in Vienna";
  const eventJsonLd = generateEventJsonLd(
    initialEvents,
    siteUrl,
    heading,
    "Highlights for the weekend in Vienna: concerts, nightlife, markets, and culture."
  );

  return (
    <main className="main-wrapper">
      {eventJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(eventJsonLd) }}
        />
      )}

      {/* Map view */}
      <EventMap initialEvents={initialEvents} renderedAt={renderedAt} />
    </main>
  );
}
