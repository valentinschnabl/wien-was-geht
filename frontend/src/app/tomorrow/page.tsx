import type { Metadata } from "next";
import EventMap from "@/components/EventMap";
import {
  getInitialEvents,
  generateEventJsonLd,
  siteUrl,
} from "@/lib/events";
import { serializeJsonLd } from "@/lib/json-ld";
import { viennaDayEnd, viennaDayStart } from "@/lib/vienna-time";

// Cache the rendered page and refresh it every 5 minutes (ISR). Filters in the
// query string (?when=, ?free=, ?category=, ?lang=, ?event=) are applied in the
// browser by EventMap, so the server never needs to read them.
export const revalidate = 300;

export const metadata: Metadata = {
  title: "Events Tomorrow in Vienna — Concerts, Parties & Culture",
  description:
    "What's on tomorrow in Vienna? Find live concerts, club parties, theatre, and culture highlights for tomorrow in Vienna on the interactive live map.",
  alternates: {
    canonical: `${siteUrl}/tomorrow`,
  },
  openGraph: {
    title: "Events Tomorrow in Vienna — Concerts, Parties & Culture | WienWasGeht",
    description:
      "What's on tomorrow in Vienna? Discover live concerts, club nights, and exhibitions tomorrow on the interactive map.",
    url: `${siteUrl}/tomorrow`,
    siteName: "WienWasGeht",
    locale: "de_AT",
    type: "website",
    images: [
      {
        url: `${siteUrl}/og-image.png`,
        width: 1200,
        height: 630,
        alt: "Events tomorrow in Vienna",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Events Tomorrow in Vienna — Concerts, Parties & Culture | WienWasGeht",
    description:
      "What's on tomorrow in Vienna? Discover live concerts, club nights, and exhibitions tomorrow on the interactive map.",
    images: [`${siteUrl}/og-image.png`],
  },
};

export default async function TomorrowPage() {
  const initialEvents = await getInitialEvents();
  // Shared with the browser so its first render matches this (cached) HTML
  const renderedAt = new Date().toISOString();

  // "Tomorrow" in Vienna, not in the server's timezone (UTC on Vercel)
  const tomorrowStart = viennaDayStart(new Date(renderedAt), 1);
  const tomorrowEnd = viennaDayEnd(new Date(renderedAt), 1);

  const tomorrowEvents = initialEvents.filter((ev) => {
    if (!ev.startTime) return false;
    const start = new Date(ev.startTime);
    const end = ev.endTime ? new Date(ev.endTime) : start;
    if (!(start <= tomorrowEnd && end >= tomorrowStart)) return false;
    return true;
  });

  const heading = "Events & Highlights Tomorrow in Vienna";
  const eventJsonLd = generateEventJsonLd(
    tomorrowEvents,
    siteUrl,
    heading,
    "All live concerts, club nights, exhibitions and events happening tomorrow in Vienna."
  );

  return (
    <main className="main-wrapper">
      {eventJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(eventJsonLd) }}
        />
      )}

      {/* Map view automatically set to tomorrow */}
      <EventMap
        renderedAt={renderedAt}
        initialEvents={tomorrowEvents}
        partialEvents
        initialQuickFilter="tomorrow"
      />
    </main>
  );
}
