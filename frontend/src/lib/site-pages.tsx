/**
 * Shared implementation of the event pages for both languages.
 *
 * German pages live at the root ("/", "/tomorrow", "/category/…", "/venue/…"),
 * English pages under "/en". Each language version renders its own language on
 * the server, has its own canonical URL and links to the other via hreflang.
 */
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import EventMap from "@/components/EventMap";
import {
  CATEGORIES_CONFIG,
  LOCATIONS_CONFIG,
  generateEventJsonLd,
  getInitialEvents,
  siteUrl,
  venueMatchesHub,
} from "@/lib/events";
import { normalizeCategory } from "@/lib/i18n";
import { serializeJsonLd } from "@/lib/json-ld";
import { localizePath, type SiteLanguage } from "@/lib/routing";
import { viennaDayEnd, viennaDayStart } from "@/lib/vienna-time";

const OG_IMAGE = `${siteUrl}/og-image.png`;

/** Canonical, hreflang alternates, Open Graph and Twitter tags for one page. */
export function pageMetadata({
  path,
  lang,
  title,
  description,
  absoluteTitle = false,
}: {
  path: string;
  lang: SiteLanguage;
  title: string;
  description: string;
  /** Skip the "| WienWasGeht" title template (used for the homepages) */
  absoluteTitle?: boolean;
}): Metadata {
  // Same URL style as the sitemap: the German homepage is the bare domain
  const absolute = (p: string) => (p === "/" ? siteUrl : `${siteUrl}${p}`);
  const url = absolute(localizePath(path, lang));
  const deUrl = absolute(localizePath(path, "de"));
  const enUrl = absolute(localizePath(path, "en"));
  const socialTitle = `${title} | WienWasGeht`;
  return {
    title: absoluteTitle ? { absolute: socialTitle } : title,
    description,
    alternates: {
      canonical: url,
      languages: { "de-AT": deUrl, en: enUrl, "x-default": deUrl },
    },
    openGraph: {
      title: socialTitle,
      description,
      url,
      siteName: "WienWasGeht",
      locale: lang === "de" ? "de_AT" : "en_US",
      alternateLocale: lang === "de" ? ["en_US"] : ["de_AT"],
      type: "website",
      images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: [OG_IMAGE],
    },
  };
}

function JsonLd({ data }: { data: unknown }) {
  if (!data) return null;
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />;
}

// ---------------------------------------------------------------------------
// Home
// ---------------------------------------------------------------------------

const HOME_TEXT = {
  de: {
    title: "Events heute in Wien — Veranstaltungen & Live-Karte",
    description:
      "Was geht heute in Wien? Konzerte, Club-Partys, Theater, Ausstellungen und Gratis-Events für heute und morgen auf der interaktiven Wien-Karte.",
    listName: "Events heute in Wien",
  },
  en: {
    title: "Events in Vienna Today — What's On & Live Map",
    description:
      "What's on in Vienna today? Concerts, club nights, theatre, exhibitions and free events for today and tomorrow on the interactive Vienna map.",
    listName: "Events in Vienna today",
  },
} as const;

export function homeMetadata(lang: SiteLanguage): Metadata {
  const text = HOME_TEXT[lang];
  return pageMetadata({ path: "/", lang, title: text.title, description: text.description, absoluteTitle: true });
}

export async function HomePage({ lang }: { lang: SiteLanguage }) {
  const initialEvents = await getInitialEvents();
  // Shared with the browser so its first render matches this (cached) HTML
  const renderedAt = new Date().toISOString();
  const text = HOME_TEXT[lang];

  return (
    <main className="main-wrapper" lang={lang}>
      <JsonLd data={generateEventJsonLd(initialEvents, siteUrl, text.listName, text.description)} />
      <EventMap initialEvents={initialEvents} renderedAt={renderedAt} initialLanguage={lang} />
    </main>
  );
}

// ---------------------------------------------------------------------------
// Tomorrow
// ---------------------------------------------------------------------------

const TOMORROW_TEXT = {
  de: {
    title: "Events morgen in Wien — Konzerte, Partys & Kultur",
    description:
      "Was geht morgen in Wien? Alle Konzerte, Club-Nächte, Theatervorstellungen und Ausstellungen für morgen auf der interaktiven Wien-Karte.",
  },
  en: {
    title: "Events Tomorrow in Vienna — Concerts, Parties & Culture",
    description:
      "What's on tomorrow in Vienna? Find live concerts, club nights, theatre and exhibitions for tomorrow on the interactive Vienna map.",
  },
} as const;

export function tomorrowMetadata(lang: SiteLanguage): Metadata {
  const text = TOMORROW_TEXT[lang];
  return pageMetadata({ path: "/tomorrow", lang, title: text.title, description: text.description });
}

export async function TomorrowPage({ lang }: { lang: SiteLanguage }) {
  const initialEvents = await getInitialEvents();
  const renderedAt = new Date().toISOString();

  // "Tomorrow" in Vienna, not in the server's timezone (UTC on Vercel)
  const tomorrowStart = viennaDayStart(new Date(renderedAt), 1);
  const tomorrowEnd = viennaDayEnd(new Date(renderedAt), 1);
  const tomorrowEvents = initialEvents.filter((ev) => {
    if (!ev.startTime) return false;
    const start = new Date(ev.startTime);
    const end = ev.endTime ? new Date(ev.endTime) : start;
    return start <= tomorrowEnd && end >= tomorrowStart;
  });

  const text = TOMORROW_TEXT[lang];
  return (
    <main className="main-wrapper" lang={lang}>
      <JsonLd data={generateEventJsonLd(tomorrowEvents, siteUrl, text.title, text.description)} />
      <EventMap
        renderedAt={renderedAt}
        initialEvents={tomorrowEvents}
        partialEvents
        initialQuickFilter="tomorrow"
        initialLanguage={lang}
      />
    </main>
  );
}

// ---------------------------------------------------------------------------
// Category hubs
// ---------------------------------------------------------------------------

export function categoryStaticParams() {
  return Object.keys(CATEGORIES_CONFIG).map((slug) => ({ slug }));
}

export function categoryMetadata(slug: string, lang: SiteLanguage): Metadata {
  const config = CATEGORIES_CONFIG[slug];
  if (!config) return {};
  const text = config.seo[lang];
  return pageMetadata({ path: `/category/${slug}`, lang, title: text.title, description: text.description });
}

export async function CategoryPage({ slug, lang }: { slug: string; lang: SiteLanguage }) {
  const config = CATEGORIES_CONFIG[slug];
  if (!config) notFound();

  const isFree = config.onlyFree === true;
  const initialEvents = await getInitialEvents();
  const renderedAt = new Date().toISOString();

  // Only this category's events go to the page (small, distinct HTML for search engines)
  const categoryEvents = initialEvents.filter((ev) => {
    if (isFree && ev.isFree !== true) return false;
    if (config.categoryKey) {
      return normalizeCategory(ev.category) === normalizeCategory(config.categoryKey);
    }
    return true;
  });

  const text = config.seo[lang];
  return (
    <main className="main-wrapper" lang={lang}>
      <JsonLd data={generateEventJsonLd(categoryEvents, siteUrl, text.title, text.description)} />
      <EventMap
        renderedAt={renderedAt}
        initialEvents={categoryEvents}
        partialEvents
        initialCategory={config.categoryKey}
        initialOnlyFree={isFree}
        initialLanguage={lang}
      />
    </main>
  );
}

// ---------------------------------------------------------------------------
// Venue hubs
// ---------------------------------------------------------------------------

export function venueStaticParams() {
  return Object.keys(LOCATIONS_CONFIG).map((slug) => ({ slug }));
}

export function venueMetadata(slug: string, lang: SiteLanguage): Metadata {
  const config = LOCATIONS_CONFIG[slug];
  if (!config) return {};
  const text = config.seo[lang];
  return pageMetadata({ path: `/venue/${slug}`, lang, title: text.title, description: text.description });
}

export async function VenuePage({ slug, lang }: { slug: string; lang: SiteLanguage }) {
  const config = LOCATIONS_CONFIG[slug];
  if (!config) notFound();

  const initialEvents = await getInitialEvents();
  const renderedAt = new Date().toISOString();
  const venueEvents = initialEvents.filter((ev) => venueMatchesHub(ev.venueName, config));
  const about = lang === "de" ? config.about : config.aboutEn;
  const text = config.seo[lang];

  // The venue itself, so the page carries stable facts beyond today's events
  const placeJsonLd = {
    "@context": "https://schema.org",
    "@type": "Place",
    name: config.name,
    description: about,
    address: {
      "@type": "PostalAddress",
      streetAddress: config.address,
      postalCode: config.postalCode,
      addressLocality: "Wien",
      addressCountry: "AT",
    },
    ...(config.website ? { url: config.website, sameAs: [config.website] } : {}),
  };

  return (
    <main className="main-wrapper" lang={lang}>
      <JsonLd data={generateEventJsonLd(venueEvents, siteUrl, text.title, text.description)} />
      <JsonLd data={placeJsonLd} />
      <EventMap
        renderedAt={renderedAt}
        initialEvents={venueEvents}
        partialEvents
        venueInfo={{
          name: config.name,
          address: config.address,
          postalCode: config.postalCode,
          district: config.district,
          about,
          website: config.website,
        }}
        initialSearchQuery={config.searchTerm}
        initialLanguage={lang}
      />
    </main>
  );
}
