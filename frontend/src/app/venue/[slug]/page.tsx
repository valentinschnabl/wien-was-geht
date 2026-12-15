import { notFound } from "next/navigation";
import type { Metadata } from "next";
import EventMap from "@/components/EventMap";
import {
  LOCATIONS_CONFIG,
  getInitialEvents,
  generateEventJsonLd,
  siteUrl,
  venueMatchesHub,
} from "@/lib/events";
import { serializeJsonLd } from "@/lib/json-ld";

// Cache the rendered page and refresh it every 5 minutes (ISR). Filters in the
// query string (?when=, ?free=, ?category=, ?lang=, ?event=) are applied in the
// browser by EventMap, so the server never needs to read them.
export const revalidate = 300;

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  return Object.keys(LOCATIONS_CONFIG).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const config = LOCATIONS_CONFIG[slug];
  if (!config) return {};

  const pageUrl = `${siteUrl}/venue/${slug}`;

  return {
    title: config.title,
    description: config.description,
    alternates: {
      canonical: pageUrl,
    },
    openGraph: {
      title: config.title,
      description: config.description,
      url: pageUrl,
      siteName: "WienWasGeht",
      locale: "de_AT",
      type: "website",
      images: [
        {
          url: `${siteUrl}/og-image.png`,
          width: 1200,
          height: 630,
          alt: config.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: config.title,
      description: config.description,
      images: [`${siteUrl}/og-image.png`],
    },
  };
}

export default async function VenuePage({ params }: Props) {
  const { slug } = await params;
  const config = LOCATIONS_CONFIG[slug];

  if (!config) {
    notFound();
  }

  const initialEvents = await getInitialEvents();
  // Shared with the browser so its first render matches this (cached) HTML
  const renderedAt = new Date().toISOString();

  // Filter events for this venue for structured data
  const venueEvents = initialEvents.filter((ev) => venueMatchesHub(ev.venueName, config));

  // The venue itself, so the page carries stable facts beyond today's events
  const placeJsonLd = {
    "@context": "https://schema.org",
    "@type": "Place",
    name: config.name,
    description: config.about,
    address: {
      "@type": "PostalAddress",
      streetAddress: config.address,
      postalCode: config.postalCode,
      addressLocality: "Wien",
      addressCountry: "AT",
    },
    ...(config.website ? { url: config.website, sameAs: [config.website] } : {}),
  };

  const heading = `Events & Schedule at ${config.name} Vienna`;
  const eventJsonLd = generateEventJsonLd(
    venueEvents,
    siteUrl,
    heading,
    config.description
  );

  return (
    <main className="main-wrapper">
      {eventJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(eventJsonLd) }}
        />
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(placeJsonLd) }}
      />

      {/* Pre-filtered Map View focused on the specific Venue */}
      <EventMap
        renderedAt={renderedAt}
        initialEvents={venueEvents}
        partialEvents
        venueInfo={{
          name: config.name,
          address: config.address,
          postalCode: config.postalCode,
          district: config.district,
          about: config.about,
          website: config.website,
        }}
        initialSearchQuery={config.searchTerm}
      />
    </main>
  );
}
