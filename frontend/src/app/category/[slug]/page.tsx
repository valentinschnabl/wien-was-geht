import { notFound } from "next/navigation";
import type { Metadata } from "next";
import EventMap from "@/components/EventMap";
import {
  CATEGORIES_CONFIG,
  getInitialEvents,
  generateEventJsonLd,
  siteUrl,
} from "@/lib/events";
import { normalizeCategory } from "@/lib/i18n";
import { serializeJsonLd } from "@/lib/json-ld";

// Cache the rendered page and refresh it every 5 minutes (ISR). Filters in the
// query string (?when=, ?free=, ?category=, ?lang=, ?event=) are applied in the
// browser by EventMap, so the server never needs to read them.
export const revalidate = 300;

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  return Object.keys(CATEGORIES_CONFIG).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const config = CATEGORIES_CONFIG[slug];
  if (!config) return {};

  const pageUrl = `${siteUrl}/category/${slug}`;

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

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const config = CATEGORIES_CONFIG[slug];

  if (!config) {
    notFound();
  }

  const isFree = config.onlyFree === true;

  const initialEvents = await getInitialEvents();
  // Shared with the browser so its first render matches this (cached) HTML
  const renderedAt = new Date().toISOString();

  // Filter events specifically for this category's JSON-LD Structured Data
  const categoryEvents = initialEvents.filter((ev) => {
    if (isFree && ev.isFree !== true) {
      return false;
    }
    if (config.categoryKey) {
      return normalizeCategory(ev.category) === normalizeCategory(config.categoryKey);
    }
    return true;
  });

  const eventJsonLd = generateEventJsonLd(
    categoryEvents,
    siteUrl,
    config.heading,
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

      {/* Pre-filtered Interactive Map View */}
      <EventMap
        renderedAt={renderedAt}
        initialEvents={categoryEvents}
        partialEvents
        initialCategory={config.categoryKey}
        initialOnlyFree={isFree}
      />
    </main>
  );
}
