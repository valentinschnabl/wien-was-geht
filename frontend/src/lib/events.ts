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
  /** Street address (shown on the venue page and in Place structured data) */
  address: string;
  postalCode: string;
  district: string;
  /** Short evergreen description, so the page has content even on days without events */
  about: string;
  /** Official website, if one is reachable */
  website?: string;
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
    address: "Baumgasse 80",
    postalCode: "1030",
    district: "Landstraße",
    about:
      "Die Arena Wien ist ein Veranstaltungsort auf dem Gelände eines ehemaligen Schlachthofs in Erdberg. Auf mehreren Bühnen drinnen und im Sommer auf der großen Open-Air-Fläche laufen Rock-, Indie-, Metal- und Hip-Hop-Konzerte, dazu Club-Nächte und Flohmärkte.",
    website: "https://arena.wien",
  },
  "flex": {
    name: "Flex",
    searchTerm: "Flex",
    title: "Events at Flex Vienna — Concerts & Club Nights",
    description:
      "Current program at the legendary Flex on the Danube Canal: live gigs, drum & bass, techno, and club nights on the live map.",
    address: "Augartenbrücke 1",
    postalCode: "1010",
    district: "Innere Stadt",
    about:
      "Das Flex liegt direkt am Donaukanal bei der Augartenbrücke. Der Club ist bekannt für seine Soundanlage und ein Programm aus Drum & Bass, Techno, Live-Konzerten und Indie-Nächten; im Sommer ist das Flex Café am Kanal ein beliebter Treffpunkt.",
    website: "https://flex.at",
  },
  "fluc": {
    name: "Fluc & Fluc Wanne",
    searchTerm: "Fluc",
    title: "Events at Fluc & Fluc Wanne — Program at Praterstern",
    description:
      "Live gigs, parties, and electronic music at Fluc and Fluc Wanne at Praterstern. Live event calendar on WienWasGeht.",
    address: "Praterstern 5",
    postalCode: "1020",
    district: "Leopoldstadt",
    about:
      "Fluc und Fluc Wanne am Praterstern sind ein Club- und Konzertort für elektronische Musik, experimentelle Live-Acts und Partys. Das Programm ist bewusst vielfältig, von Techno über Noise bis zu Indie-Konzerten.",
    website: "https://fluc.at",
  },
  "pratersauna": {
    name: "Pratersauna",
    searchTerm: "Pratersauna",
    title: "Parties at Pratersauna Vienna — Clubbing & Open-Air",
    description:
      "Club nights, pool sessions, and electronic beats at Pratersauna in Vienna's Prater on the interactive live map.",
    address: "Waldsteingartenstraße 135",
    postalCode: "1020",
    district: "Leopoldstadt",
    about:
      "Die Pratersauna ist ein Club in einem ehemaligen Saunabad im Prater, mit Pool im Außenbereich. Im Programm stehen vor allem elektronische Club-Nächte und Open-Air-Events in der warmen Jahreszeit.",
  },
  "sass": {
    name: "SASS Music Club",
    searchTerm: "SASS",
    title: "Events at SASS Music Club — Electronic Music at Karlsplatz",
    description:
      "House, techno, and intimate club culture at SASS Music Club at Karlsplatz, Vienna. Today's live events on WienWasGeht.",
    address: "Karlsplatz 1",
    postalCode: "1010",
    district: "Innere Stadt",
    about:
      "Der SASS Music Club am Karlsplatz ist ein kleiner Club für House und Techno mitten in der Stadt. Internationale und lokale DJs legen hier in intimer Atmosphäre auf.",
    website: "https://sassvienna.com",
  },
  "porgy-bess": {
    name: "Porgy & Bess",
    searchTerm: "Porgy & Bess",
    title: "Concerts at Porgy & Bess — Vienna Jazz & Music Club",
    description:
      "Live concert program at Porgy & Bess jazz club in Riemergasse: jazz, world music, and live concerts on the map.",
    address: "Riemergasse 11",
    postalCode: "1010",
    district: "Innere Stadt",
    about:
      "Porgy & Bess ist der bekannteste Jazzclub Wiens, in der Riemergasse nahe dem Stubentor. Auf dem Programm stehen Jazz, Improvisation, Weltmusik und verwandte Stile mit lokalen und internationalen Musiker*innen.",
    website: "https://www.porgy.at",
  },
  "wiener-konzerthaus": {
    name: "Wiener Konzerthaus",
    searchTerm: "Konzerthaus",
    title: "Concerts at Wiener Konzerthaus — Classical, Jazz & Pop",
    description:
      "Current schedule at Wiener Konzerthaus on Lothringerstraße: classical performances, chamber orchestra, world music, and concerts.",
    address: "Lothringerstraße 20",
    postalCode: "1030",
    district: "Landstraße",
    about:
      "Das Wiener Konzerthaus am Rand des Stadtparks ist eines der großen Konzerthäuser der Stadt. In mehreren Sälen laufen Klassik, Neue Musik, Jazz, Weltmusik und Pop.",
    website: "https://konzerthaus.at",
  },
  "chelsea": {
    name: "Chelsea",
    searchTerm: "Chelsea",
    title: "Events at Chelsea Vienna — Live Gigs & Britpop at the Arches",
    description:
      "Concerts, indie gigs, and DJ nights at Chelsea under the historic Vienna Gürtel Stadtbahn arches.",
    address: "Lerchenfelder Gürtel, U-Bahnbögen 29–30",
    postalCode: "1080",
    district: "Josefstadt",
    about:
      "Das Chelsea in den Stadtbahnbögen am Lerchenfelder Gürtel ist ein Lokal für Indie, Rock und Britpop. Neben Live-Konzerten gibt es DJ-Nächte und Fußballübertragungen.",
    website: "https://www.chelsea.co.at",
  },
  "the-loft": {
    name: "The Loft",
    searchTerm: "The Loft",
    title: "Events at The Loft Vienna — Parties, Slams & Gigs",
    description:
      "Current schedule at The Loft at Lerchenfelder Gürtel: 90s parties, poetry slams, live concerts, and DJ club nights.",
    address: "Lerchenfelder Gürtel 37",
    postalCode: "1160",
    district: "Ottakring",
    about:
      "The Loft am Lerchenfelder Gürtel ist ein Lokal auf mehreren Ebenen mit Konzerten, Poetry Slams, Lesungen und Partys von 90er-Nächten bis Indie.",
    website: "https://www.theloft.at",
  },
  "das-werk": {
    name: "Das WERK",
    searchTerm: "Das WERK",
    title: "Events at Das WERK Vienna — Art & Underground Club Culture",
    description:
      "Electronic music, art, and underground nightlife at Das WERK at Spittelauer Lände on the Danube Canal.",
    address: "Spittelauer Lände 12",
    postalCode: "1090",
    district: "Alsergrund",
    about:
      "Das WERK an der Spittelauer Lände ist ein Club- und Kulturort für elektronische Musik und Underground-Kultur, direkt am Donaukanal.",
    website: "https://www.daswerk.org",
  },
  "grelle-forelle": {
    name: "Grelle Forelle",
    searchTerm: "Grelle Forelle",
    title: "Events at Grelle Forelle — Techno & Underground at the Canal",
    description:
      "Top techno lineups and underground electronic music at Grelle Forelle at Spittelauer Lände on the live map.",
    address: "Spittelauer Lände 12",
    postalCode: "1090",
    district: "Alsergrund",
    about:
      "Die Grelle Forelle an der Spittelauer Lände ist einer der bekanntesten Techno-Clubs Wiens, mit internationalen Bookings und langen Club-Nächten am Donaukanal.",
    website: "https://www.grelleforelle.com",
  },
  // Venues with official programme feeds (see backend venue-feeds connector)
  "reigen": {
    name: "Reigen",
    searchTerm: "Reigen",
    title: "Reigen Wien — Programm, Konzerte & Clubbing heute",
    description:
      "Live-Konzerte, Weltmusik, Latin und Club-Nächte im Reigen in der Hadikgasse (14. Bezirk): das aktuelle Programm für heute und morgen auf der Wien-Karte.",
    address: "Hadikgasse 62",
    postalCode: "1140",
    district: "Penzing",
    about:
      "Das Reigen in der Hadikgasse ist ein Live-Club für Weltmusik, Latin, Jazz, Blues und Singer-Songwriter, dazu kommen Tanz- und Club-Abende.",
    website: "https://www.reigen.at",
  },
  "loop": {
    name: "Loop",
    searchTerm: "Loop",
    title: "Loop Bar Wien — Jazz-Sessions & Live-Musik am Gürtel",
    description:
      "Jazz-Sessions, Jams und Live-Musik in der Loop Bar in den U6-Bögen am Lerchenfelder Gürtel: was heute und morgen auf dem Programm steht.",
    address: "Lerchenfelder Gürtel, U-Bahn-Bogen 26–27",
    postalCode: "1080",
    district: "Josefstadt",
    about:
      "Die Loop Bar in den U6-Bögen am Lerchenfelder Gürtel bietet regelmäßige Jazz-Sessions, Jams und Live-Musik, oft bei freier Spende.",
    website: "https://loop.co.at",
  },
  "mak": {
    name: "MAK – Museum für angewandte Kunst",
    searchTerm: "MAK – Museum",
    title: "MAK Wien — Veranstaltungen, Führungen & Eröffnungen",
    description:
      "Führungen, Ausstellungseröffnungen, Vorträge und Workshops im MAK – Museum für angewandte Kunst am Stubenring: die Termine für heute und morgen.",
    address: "Stubenring 5",
    postalCode: "1010",
    district: "Innere Stadt",
    about:
      "Das MAK – Museum für angewandte Kunst am Stubenring zeigt Design, Architektur und Kunsthandwerk. Neben den Ausstellungen gibt es Führungen, Vorträge, Workshops und Eröffnungen.",
    website: "https://www.mak.at",
  },
  "kabarett-niedermair": {
    name: "Kabarett Niedermair",
    searchTerm: "Niedermair",
    title: "Kabarett Niedermair — Spielplan heute & morgen",
    description:
      "Kabarett und Comedy im Kabarett Niedermair in der Josefstadt: welche Programme heute und morgen gespielt werden, mit Uhrzeit und Lage auf der Karte.",
    address: "Lenaugasse 1a",
    postalCode: "1080",
    district: "Josefstadt",
    about:
      "Das Kabarett Niedermair in der Josefstadt ist eine der traditionsreichen Kabarettbühnen Wiens. Gespielt werden Programme bekannter und neuer Kabarettist*innen, oft mehrmals pro Woche.",
    website: "https://www.niedermair.at",
  },
  "filmmuseum": {
    name: "Österreichisches Filmmuseum",
    searchTerm: "Filmmuseum",
    title: "Filmmuseum Wien — Kinoprogramm heute & morgen",
    description:
      "Das aktuelle Kinoprogramm des Österreichischen Filmmuseums in der Albertina: Filmklassiker, Retrospektiven und Reihen für heute und morgen.",
    address: "Augustinerstraße 1",
    postalCode: "1010",
    district: "Innere Stadt",
    about:
      "Das Österreichische Filmmuseum im Gebäude der Albertina zeigt Filmgeschichte im Kino: Retrospektiven, Klassiker, Experimentalfilm und thematische Reihen, viele davon von Filmkopie.",
    website: "https://www.filmmuseum.at",
  },
  "sargfabrik": {
    name: "Sargfabrik",
    searchTerm: "Sargfabrik",
    title: "Sargfabrik Wien — Konzerte & Kulturprogramm",
    description:
      "Konzerte, Kindervorstellungen und Kultur in der Sargfabrik in Penzing: das Programm für heute und morgen auf der Wien-Karte.",
    address: "Goldschlagstraße 169",
    postalCode: "1140",
    district: "Penzing",
    about:
      "Die Sargfabrik ist ein Wohn- und Kulturprojekt in einer ehemaligen Sargfabrik in Penzing. Im Kulturhaus laufen Konzerte von Jazz bis Weltmusik, Kindervorstellungen und Lesungen.",
    website: "https://sargfabrik.at",
  },
};
