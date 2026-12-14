import type { EventRecord } from "@/components/MapView";

export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.wienwasgeht.at";

/**
 * Keeps only the fields the website uses. The API also returns provider,
 * externalId, createdAt and updatedAt, which would otherwise be shipped to
 * every visitor twice (rendered HTML + React payload).
 */
export function toEventRecord(raw: Record<string, unknown>): EventRecord {
  const pick = <T,>(key: string) => raw[key] as T;
  return {
    id: pick<string>("id"),
    title: pick<string>("title"),
    venueName: pick<string | null>("venueName"),
    description: pick<string | null>("description"),
    latitude: pick<number | null>("latitude"),
    longitude: pick<number | null>("longitude"),
    startTime: pick<string | null>("startTime"),
    endTime: pick<string | null>("endTime"),
    url: pick<string | null>("url"),
    imageUrl: pick<string | null>("imageUrl"),
    category: pick<string | null>("category"),
    isFree: pick<boolean | null>("isFree"),
  };
}

export async function getInitialEvents(): Promise<EventRecord[]> {
  const isBuild = process.env.NEXT_PHASE === "phase-production-build";
  try {
    const rawApiBase =
      process.env.INTERNAL_API_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      "http://localhost:3000";
    const apiBase = rawApiBase.replace(/\/+$/, "");

    const res = await fetch(`${apiBase}/api/v1/events?limit=1000`, {
      next: { revalidate: 300 }, // ISR: refresh every 5 minutes
    });

    if (!res.ok) {
      throw new Error(`Events API responded with ${res.status}`);
    }

    const json = await res.json();
    return ((json.data ?? []) as Record<string, unknown>[]).map(toEventRecord);
  } catch (err) {
    // During the build, render an empty shell (the browser loads events itself)
    // so a sleeping API cannot break deploys. During a cache refresh, rethrow:
    // Next.js then keeps serving the last good page instead of caching an empty one.
    if (isBuild) return [];
    throw err;
  }
}

export function safeIsoDate(dateStr?: string | null): string | null {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

export function generateEventJsonLd(
  events: EventRecord[],
  baseUrl: string,
  listName = "Events in Vienna today",
  listDescription = "Live events, concerts, nightlife and culture happening in Vienna today"
) {
  const validEvents = events
    .filter((ev) => ev.title && safeIsoDate(ev.startTime))
    .slice(0, 50);

  if (validEvents.length === 0) return null;

  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": listName,
    "description": listDescription,
    "numberOfItems": validEvents.length,
    "itemListElement": validEvents.map((ev, index) => {
      const startDate = safeIsoDate(ev.startTime)!;
      const endDate = safeIsoDate(ev.endTime);
      const eventId = `${baseUrl}/?event=${encodeURIComponent(ev.id)}`;

      // Only data we actually have: no guessed performer, organizer, postcode or sale dates
      return {
        "@type": "ListItem",
        "position": index + 1,
        "item": {
          "@type": "Event",
          "@id": `${eventId}#event`,
          "name": ev.title,
          "description":
            ev.description ||
            `${ev.title} in Vienna (${ev.venueName || "Vienna"}). Live map and details on WienWasGeht.`,
          "startDate": startDate,
          ...(endDate ? { "endDate": endDate } : {}),
          "eventStatus": "https://schema.org/EventScheduled",
          "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
          "location": {
            "@type": "Place",
            "name": ev.venueName || "Vienna",
            "address": {
              "@type": "PostalAddress",
              "addressLocality": "Wien",
              "addressCountry": "AT",
            },
            ...(typeof ev.latitude === "number" &&
            typeof ev.longitude === "number" &&
            ev.latitude !== 0
              ? {
                  "geo": {
                    "@type": "GeoCoordinates",
                    "latitude": ev.latitude,
                    "longitude": ev.longitude,
                  },
                }
              : {}),
          },
          ...(ev.imageUrl ? { "image": [ev.imageUrl] } : {}),
          ...(ev.url || ev.isFree === true
            ? {
                "offers": {
                  "@type": "Offer",
                  "url": ev.url || eventId,
                  ...(ev.isFree === true ? { "price": "0", "priceCurrency": "EUR" } : {}),
                },
              }
            : {}),
        },
      };
    }),
  };
}

export interface CategoryHubConfig {
  name: string;
  categoryKey?: string;
  onlyFree?: boolean;
  title: string;
  description: string;
  heading: string;
}

export const CATEGORY_TO_SLUG: Record<string, string> = {
  Nightlife: "nightlife",
  Music: "concerts",
  Culture: "culture",
  Family: "family",
  Sports: "sports",
  Culinary: "culinary",
};

export const SLUG_TO_CATEGORY: Record<string, string> = {
  nightlife: "Nightlife",
  concerts: "Music",
  culture: "Culture",
  family: "Family",
  sports: "Sports",
  culinary: "Culinary",
};

export const CATEGORIES_CONFIG: Record<string, CategoryHubConfig> = {
  nightlife: {
    name: "Clubs & Nightlife",
    categoryKey: "Nightlife",
    title: "Clubs & Nightlife in Vienna — Parties, Techno & Events",
    description:
      "What's on tonight in Vienna? Discover live club parties, techno raves, DJ sets, and nightlife events in Vienna on the interactive live map.",
    heading: "Nightlife, Clubs & Parties in Vienna",
  },
  concerts: {
    name: "Concerts & Live Music",
    categoryKey: "Music",
    title: "Live Concerts in Vienna — Gigs & Live Music Today",
    description:
      "All live concerts today and tomorrow in Vienna: rock, indie, pop, jazz, classical, and singer-songwriter gigs on the interactive live event map.",
    heading: "Concerts & Live Music in Vienna",
  },
  culture: {
    name: "Culture & Theatre",
    categoryKey: "Culture",
    title: "Culture, Theatre & Exhibitions in Vienna",
    description:
      "Theatre, cabaret, art exhibitions, and cultural highlights in Vienna today. Explore culture events on the interactive live Vienna map.",
    heading: "Culture, Theatre & Art Exhibitions in Vienna",
  },
  free: {
    name: "Free Events",
    onlyFree: true,
    title: "Free Events in Vienna — No Admission / Free Entry",
    description:
      "Free things to do in Vienna today: free concerts, open-air festivals, art shows, and community events with free admission.",
    heading: "Free Events & Free Things to Do in Vienna",
  },
  family: {
    name: "Family & Kids",
    categoryKey: "Family",
    title: "Family & Kids Events in Vienna — Activities & Fun",
    description:
      "Family-friendly events, children's theatre, workshops, and outdoor fun today in Vienna on the interactive live map.",
    heading: "Family & Kids Activities in Vienna",
  },
  sports: {
    name: "Sports & Fitness",
    categoryKey: "Sports",
    title: "Sports & Fitness Events in Vienna — Runs, Yoga & Games",
    description:
      "Sports events, public runs, outdoor fitness, yoga sessions, and tournaments in Vienna on the interactive live map.",
    heading: "Sports, Fitness & Outdoor Events in Vienna",
  },
  culinary: {
    name: "Food & Street Food",
    categoryKey: "Culinary",
    title: "Food & Street Food Events in Vienna — Markets & Tastings",
    description:
      "Street food markets, food festivals, wine tastings, and culinary pop-ups today in Vienna on the live map.",
    heading: "Culinary, Food Markets & Tastings in Vienna",
  },
};

export interface LocationHubConfig {
  name: string;
  searchTerm: string;
  title: string;
  description: string;
}

/**
 * Returns true when an event's venue name belongs to the given venue hub.
 * Shared by the venue hub page filter and the venue links in the event list.
 */
export function venueMatchesHub(
  venueName: string | null | undefined,
  config: LocationHubConfig
): boolean {
  if (!venueName) return false;
  return venueName.toLowerCase().includes(config.searchTerm.toLowerCase());
}

/** Finds the venue hub slug (e.g. "flex") for an event's venue name, if one exists. */
export function getVenueSlug(venueName: string | null | undefined): string | undefined {
  if (!venueName) return undefined;
  return Object.keys(LOCATIONS_CONFIG).find((slug) =>
    venueMatchesHub(venueName, LOCATIONS_CONFIG[slug])
  );
}

export const LOCATIONS_CONFIG: Record<string, LocationHubConfig> = {
  "arena-wien": {
    name: "Arena Wien",
    searchTerm: "Arena Wien",
    title: "Events at Arena Wien — Concerts & Open-Air Schedule",
    description:
      "Current event schedule at Arena Wien (Baumgasse, Erdberg): live concerts, open-airs, and club nights on the live map.",
  },
  "flex": {
    name: "Flex",
    searchTerm: "Flex",
    title: "Events at Flex Vienna — Concerts & Club Nights",
    description:
      "Current program at the legendary Flex on the Danube Canal: live gigs, drum & bass, techno, and club nights on the live map.",
  },
  "fluc": {
    name: "Fluc & Fluc Wanne",
    searchTerm: "Fluc",
    title: "Events at Fluc & Fluc Wanne — Program at Praterstern",
    description:
      "Live gigs, parties, and electronic music at Fluc and Fluc Wanne at Praterstern. Live event calendar on WienWasGeht.",
  },
  "pratersauna": {
    name: "Pratersauna",
    searchTerm: "Pratersauna",
    title: "Parties at Pratersauna Vienna — Clubbing & Open-Air",
    description:
      "Club nights, pool sessions, and electronic beats at Pratersauna in Vienna's Prater on the interactive live map.",
  },
  "sass": {
    name: "SASS Music Club",
    searchTerm: "SASS",
    title: "Events at SASS Music Club — Electronic Music at Karlsplatz",
    description:
      "House, techno, and intimate club culture at SASS Music Club at Karlsplatz, Vienna. Today's live events on WienWasGeht.",
  },
  "porgy-bess": {
    name: "Porgy & Bess",
    searchTerm: "Porgy & Bess",
    title: "Concerts at Porgy & Bess — Vienna Jazz & Music Club",
    description:
      "Live concert program at Porgy & Bess jazz club in Riemergasse: jazz, world music, and live concerts on the map.",
  },
  "wiener-konzerthaus": {
    name: "Wiener Konzerthaus",
    searchTerm: "Konzerthaus",
    title: "Concerts at Wiener Konzerthaus — Classical, Jazz & Pop",
    description:
      "Current schedule at Wiener Konzerthaus on Lothringerstraße: classical performances, chamber orchestra, world music, and concerts.",
  },
  "chelsea": {
    name: "Chelsea",
    searchTerm: "Chelsea",
    title: "Events at Chelsea Vienna — Live Gigs & Britpop at the Arches",
    description:
      "Concerts, indie gigs, and DJ nights at Chelsea under the historic Vienna Gürtel Stadtbahn arches.",
  },
  "the-loft": {
    name: "The Loft",
    searchTerm: "The Loft",
    title: "Events at The Loft Vienna — Parties, Slams & Gigs",
    description:
      "Current schedule at The Loft at Lerchenfelder Gürtel: 90s parties, poetry slams, live concerts, and DJ club nights.",
  },
  "das-werk": {
    name: "Das WERK",
    searchTerm: "Das WERK",
    title: "Events at Das WERK Vienna — Art & Underground Club Culture",
    description:
      "Electronic music, art, and underground nightlife at Das WERK at Spittelauer Lände on the Danube Canal.",
  },
  "grelle-forelle": {
    name: "Grelle Forelle",
    searchTerm: "Grelle Forelle",
    title: "Events at Grelle Forelle — Techno & Underground at the Canal",
    description:
      "Top techno lineups and underground electronic music at Grelle Forelle at Spittelauer Lände on the live map.",
  },
  // Venues with official programme feeds (see backend venue-feeds connector)
  "reigen": {
    name: "Reigen",
    searchTerm: "Reigen",
    title: "Reigen Wien — Programm, Konzerte & Clubbing heute",
    description:
      "Live-Konzerte, Weltmusik, Latin und Club-Nächte im Reigen in der Hadikgasse (14. Bezirk): das aktuelle Programm für heute und morgen auf der Wien-Karte.",
  },
  "loop": {
    name: "Loop",
    searchTerm: "Loop",
    title: "Loop Bar Wien — Jazz-Sessions & Live-Musik am Gürtel",
    description:
      "Jazz-Sessions, Jams und Live-Musik in der Loop Bar in den U6-Bögen am Lerchenfelder Gürtel: was heute und morgen auf dem Programm steht.",
  },
  "mak": {
    name: "MAK – Museum für angewandte Kunst",
    searchTerm: "MAK – Museum",
    title: "MAK Wien — Veranstaltungen, Führungen & Eröffnungen",
    description:
      "Führungen, Ausstellungseröffnungen, Vorträge und Workshops im MAK – Museum für angewandte Kunst am Stubenring: die Termine für heute und morgen.",
  },
  "kabarett-niedermair": {
    name: "Kabarett Niedermair",
    searchTerm: "Niedermair",
    title: "Kabarett Niedermair — Spielplan heute & morgen",
    description:
      "Kabarett und Comedy im Kabarett Niedermair in der Josefstadt: welche Programme heute und morgen gespielt werden, mit Uhrzeit und Lage auf der Karte.",
  },
  "filmmuseum": {
    name: "Österreichisches Filmmuseum",
    searchTerm: "Filmmuseum",
    title: "Filmmuseum Wien — Kinoprogramm heute & morgen",
    description:
      "Das aktuelle Kinoprogramm des Österreichischen Filmmuseums in der Albertina: Filmklassiker, Retrospektiven und Reihen für heute und morgen.",
  },
  "sargfabrik": {
    name: "Sargfabrik",
    searchTerm: "Sargfabrik",
    title: "Sargfabrik Wien — Konzerte & Kulturprogramm",
    description:
      "Konzerte, Kindervorstellungen und Kultur in der Sargfabrik in Penzing: das Programm für heute und morgen auf der Wien-Karte.",
  },
};
