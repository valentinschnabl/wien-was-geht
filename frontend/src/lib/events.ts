import type { EventRecord } from "@/components/MapView";

export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.wienwasgeht.at";

/**
 * Keeps only the fields the website uses. The API also returns externalId,
 * createdAt and updatedAt, which would otherwise be shipped to every visitor
 * twice (rendered HTML + React payload).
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
    // Shown as "Quelle: …" on the event (attribution of the data source)
    provider: pick<string | null>("provider"),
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

export interface HubSeoText {
  title: string;
  description: string;
}

export interface CategoryHubConfig {
  name: string;
  categoryKey?: string;
  onlyFree?: boolean;
  /** Search titles and descriptions for the German ("/…") and English ("/en/…") pages */
  seo: { de: HubSeoText; en: HubSeoText };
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
    seo: {
      de: {
        title: "Clubs & Partys in Wien heute — Techno, House & Nightlife",
        description:
          "Was geht heute Nacht in Wien? Alle Club-Nächte, Techno-Partys, DJ-Sets und Nightlife-Events für heute und morgen auf der Live-Karte.",
      },
      en: {
        title: "Clubs & Nightlife in Vienna — Parties, Techno & Events",
        description:
          "What's on tonight in Vienna? Discover live club parties, techno raves, DJ sets, and nightlife events in Vienna on the interactive live map.",
      },
    },
    heading: "Nightlife, Clubs & Parties in Vienna",
  },
  concerts: {
    name: "Concerts & Live Music",
    categoryKey: "Music",
    seo: {
      de: {
        title: "Konzerte in Wien heute — Live-Musik & Gigs",
        description:
          "Alle Konzerte heute und morgen in Wien: Rock, Indie, Pop, Jazz, Klassik und Singer-Songwriter auf der interaktiven Wien-Karte.",
      },
      en: {
        title: "Live Concerts in Vienna — Gigs & Live Music Today",
        description:
          "All live concerts today and tomorrow in Vienna: rock, indie, pop, jazz, classical, and singer-songwriter gigs on the interactive live event map.",
      },
    },
    heading: "Concerts & Live Music in Vienna",
  },
  culture: {
    name: "Culture & Theatre",
    categoryKey: "Culture",
    seo: {
      de: {
        title: "Kultur in Wien heute — Theater, Kabarett & Ausstellungen",
        description:
          "Theater, Kabarett, Lesungen und Ausstellungen in Wien heute und morgen: das Kulturprogramm auf der Live-Karte.",
      },
      en: {
        title: "Culture, Theatre & Exhibitions in Vienna",
        description:
          "Theatre, cabaret, art exhibitions, and cultural highlights in Vienna today. Explore culture events on the interactive live Vienna map.",
      },
    },
    heading: "Culture, Theatre & Art Exhibitions in Vienna",
  },
  free: {
    name: "Free Events",
    onlyFree: true,
    seo: {
      de: {
        title: "Gratis Events in Wien heute — Eintritt frei",
        description:
          "Kostenlos ausgehen in Wien: alle Events mit freiem Eintritt heute und morgen, von Konzerten und Ausstellungen bis zu Open Airs.",
      },
      en: {
        title: "Free Events in Vienna — No Admission / Free Entry",
        description:
          "Free things to do in Vienna today: free concerts, open-air festivals, art shows, and community events with free admission.",
      },
    },
    heading: "Free Events & Free Things to Do in Vienna",
  },
  family: {
    name: "Family & Kids",
    categoryKey: "Family",
    seo: {
      de: {
        title: "Familien-Events in Wien heute — Kinder & Familie",
        description:
          "Kindertheater, Workshops, Feste und Ausflüge: Veranstaltungen für Familien und Kinder in Wien heute und morgen.",
      },
      en: {
        title: "Family & Kids Events in Vienna — Activities & Fun",
        description:
          "Family-friendly events, children's theatre, workshops, and outdoor fun today in Vienna on the interactive live map.",
      },
    },
    heading: "Family & Kids Activities in Vienna",
  },
  sports: {
    name: "Sports & Fitness",
    categoryKey: "Sports",
    seo: {
      de: {
        title: "Sport-Events in Wien heute — Laufen, Yoga & Fitness",
        description:
          "Laufevents, Outdoor-Training, Yoga im Park und Turniere in Wien heute und morgen zum Mitmachen.",
      },
      en: {
        title: "Sports & Fitness Events in Vienna — Runs, Yoga & Games",
        description:
          "Sports events, public runs, outdoor fitness, yoga sessions, and tournaments in Vienna on the interactive live map.",
      },
    },
    heading: "Sports, Fitness & Outdoor Events in Vienna",
  },
  culinary: {
    name: "Food & Street Food",
    categoryKey: "Culinary",
    seo: {
      de: {
        title: "Food-Events in Wien heute — Märkte & Street Food",
        description:
          "Street-Food-Märkte, Food-Festivals und Verkostungen in Wien heute und morgen auf der Karte.",
      },
      en: {
        title: "Food & Street Food Events in Vienna — Markets & Tastings",
        description:
          "Street food markets, food festivals, wine tastings, and culinary pop-ups today in Vienna on the live map.",
      },
    },
    heading: "Culinary, Food Markets & Tastings in Vienna",
  },
};

export interface LocationHubConfig {
  name: string;
  searchTerm: string;
  /** Search titles and descriptions for the German ("/…") and English ("/en/…") pages */
  seo: { de: HubSeoText; en: HubSeoText };
  /** Street address (shown on the venue page and in Place structured data) */
  address: string;
  postalCode: string;
  district: string;
  /** Short evergreen description (German), so the page has content even on days without events */
  about: string;
  /** The same description in English for /en/venue/… */
  aboutEn: string;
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
    seo: {
      de: {
        title: "Arena Wien — Programm, Konzerte & Open Airs heute",
        description:
          "Konzerte, Club-Nächte und Open Airs in der Arena Wien in Erdberg: das Programm für heute und morgen auf der Wien-Karte.",
      },
      en: {
        title: "Arena Wien — Concerts, Club Nights & Open-Air Schedule",
        description:
          "Concerts, club nights and open-airs at Arena Wien in Erdberg: what's on today and tomorrow on the live Vienna map.",
      },
    },
    address: "Baumgasse 80",
    postalCode: "1030",
    district: "Landstraße",
    about:
      "Die Arena Wien ist ein Veranstaltungsort auf dem Gelände eines ehemaligen Schlachthofs in Erdberg. Auf mehreren Bühnen drinnen und im Sommer auf der großen Open-Air-Fläche laufen Rock-, Indie-, Metal- und Hip-Hop-Konzerte, dazu Club-Nächte und Flohmärkte.",
    aboutEn:
      "Arena Wien is a venue on the grounds of a former slaughterhouse in Erdberg. Its indoor stages and, in summer, the large open-air area host rock, indie, metal and hip-hop concerts, plus club nights and flea markets.",
    website: "https://arena.wien",
  },
  "flex": {
    name: "Flex",
    searchTerm: "Flex",
    seo: {
      de: {
        title: "Flex Wien — Programm, Konzerte & Club-Nächte heute",
        description:
          "Live-Gigs, Drum & Bass, Techno und Indie-Nächte im Flex am Donaukanal: das Programm für heute und morgen.",
      },
      en: {
        title: "Flex Vienna — Concerts & Club Nights on the Danube Canal",
        description:
          "Live gigs, drum & bass, techno and indie nights at Flex on the Danube Canal: what's on today and tomorrow.",
      },
    },
    address: "Augartenbrücke 1",
    postalCode: "1010",
    district: "Innere Stadt",
    about:
      "Das Flex liegt direkt am Donaukanal bei der Augartenbrücke. Der Club ist bekannt für seine Soundanlage und ein Programm aus Drum & Bass, Techno, Live-Konzerten und Indie-Nächten; im Sommer ist das Flex Café am Kanal ein beliebter Treffpunkt.",
    aboutEn:
      "Flex sits right on the Danube Canal by the Augartenbrücke. The club is known for its sound system and a programme of drum & bass, techno, live concerts and indie nights; in summer, Flex Café by the canal is a popular meeting spot.",
    website: "https://flex.at",
  },
  "fluc": {
    name: "Fluc & Fluc Wanne",
    searchTerm: "Fluc",
    seo: {
      de: {
        title: "Fluc & Fluc Wanne — Programm am Praterstern heute",
        description:
          "Elektronische Musik, Live-Acts und Partys im Fluc und in der Fluc Wanne am Praterstern: das Programm für heute und morgen.",
      },
      en: {
        title: "Fluc & Fluc Wanne — What's On at Praterstern",
        description:
          "Electronic music, live acts and parties at Fluc and Fluc Wanne at Praterstern, Vienna: today's and tomorrow's programme.",
      },
    },
    address: "Praterstern 5",
    postalCode: "1020",
    district: "Leopoldstadt",
    about:
      "Fluc und Fluc Wanne am Praterstern sind ein Club- und Konzertort für elektronische Musik, experimentelle Live-Acts und Partys. Das Programm ist bewusst vielfältig, von Techno über Noise bis zu Indie-Konzerten.",
    aboutEn:
      "Fluc and Fluc Wanne at Praterstern are a club and concert space for electronic music, experimental live acts and parties. The programme is deliberately varied, from techno and noise to indie concerts.",
    website: "https://fluc.at",
  },
  "pratersauna": {
    name: "Pratersauna",
    searchTerm: "Pratersauna",
    seo: {
      de: {
        title: "Pratersauna Wien — Club-Nächte & Open Airs",
        description:
          "Club-Nächte, Pool-Partys und elektronische Musik in der Pratersauna im Prater: was heute und morgen los ist.",
      },
      en: {
        title: "Pratersauna Vienna — Club Nights & Open-Airs",
        description:
          "Club nights, pool sessions and electronic music at Pratersauna in Vienna's Prater: what's on today and tomorrow.",
      },
    },
    address: "Waldsteingartenstraße 135",
    postalCode: "1020",
    district: "Leopoldstadt",
    about:
      "Die Pratersauna ist ein Club in einem ehemaligen Saunabad im Prater, mit Pool im Außenbereich. Im Programm stehen vor allem elektronische Club-Nächte und Open-Air-Events in der warmen Jahreszeit.",
    aboutEn:
      "Pratersauna is a club in a former sauna building in the Prater, with an outdoor pool. The programme focuses on electronic club nights and, in the warmer months, open-air events.",
  },
  "sass": {
    name: "SASS Music Club",
    searchTerm: "SASS",
    seo: {
      de: {
        title: "SASS Music Club Wien — House & Techno am Karlsplatz",
        description:
          "House, Techno und intime Club-Nächte im SASS Music Club am Karlsplatz: das Programm für heute und morgen.",
      },
      en: {
        title: "SASS Music Club — House & Techno at Karlsplatz",
        description:
          "House, techno and intimate club nights at SASS Music Club at Karlsplatz, Vienna: what's on today and tomorrow.",
      },
    },
    address: "Karlsplatz 1",
    postalCode: "1010",
    district: "Innere Stadt",
    about:
      "Der SASS Music Club am Karlsplatz ist ein kleiner Club für House und Techno mitten in der Stadt. Internationale und lokale DJs legen hier in intimer Atmosphäre auf.",
    aboutEn:
      "SASS Music Club at Karlsplatz is a small house and techno club in the city centre, where international and local DJs play in an intimate setting.",
    website: "https://sassvienna.com",
  },
  "porgy-bess": {
    name: "Porgy & Bess",
    searchTerm: "Porgy & Bess",
    seo: {
      de: {
        title: "Porgy & Bess Wien — Jazzclub Programm heute",
        description:
          "Jazz, Improvisation und Weltmusik im Porgy & Bess in der Riemergasse: die Konzerte für heute und morgen.",
      },
      en: {
        title: "Porgy & Bess — Vienna Jazz Club Programme",
        description:
          "Jazz, improvisation and world music at Porgy & Bess in Riemergasse, Vienna: tonight's and tomorrow's concerts.",
      },
    },
    address: "Riemergasse 11",
    postalCode: "1010",
    district: "Innere Stadt",
    about:
      "Porgy & Bess ist der bekannteste Jazzclub Wiens, in der Riemergasse nahe dem Stubentor. Auf dem Programm stehen Jazz, Improvisation, Weltmusik und verwandte Stile mit lokalen und internationalen Musiker*innen.",
    aboutEn:
      "Porgy & Bess is Vienna's best-known jazz club, in Riemergasse near Stubentor. The programme covers jazz, improvised music, world music and related styles with local and international musicians.",
    website: "https://www.porgy.at",
  },
  "wiener-konzerthaus": {
    name: "Wiener Konzerthaus",
    searchTerm: "Konzerthaus",
    seo: {
      de: {
        title: "Wiener Konzerthaus — Konzerte heute & morgen",
        description:
          "Klassik, Neue Musik, Jazz und Pop im Wiener Konzerthaus am Stadtpark: das Konzertprogramm für heute und morgen.",
      },
      en: {
        title: "Wiener Konzerthaus — Concerts Today & Tomorrow",
        description:
          "Classical, contemporary, jazz and pop concerts at the Wiener Konzerthaus by the Stadtpark: today's and tomorrow's programme.",
      },
    },
    address: "Lothringerstraße 20",
    postalCode: "1030",
    district: "Landstraße",
    about:
      "Das Wiener Konzerthaus am Rand des Stadtparks ist eines der großen Konzerthäuser der Stadt. In mehreren Sälen laufen Klassik, Neue Musik, Jazz, Weltmusik und Pop.",
    aboutEn:
      "The Wiener Konzerthaus by the Stadtpark is one of the city's major concert halls. Its several halls host classical music, contemporary music, jazz, world music and pop.",
    website: "https://konzerthaus.at",
  },
  "chelsea": {
    name: "Chelsea",
    searchTerm: "Chelsea",
    seo: {
      de: {
        title: "Chelsea Wien — Konzerte & DJ-Nächte am Gürtel",
        description:
          "Indie-Konzerte, Britpop- und DJ-Nächte im Chelsea in den Stadtbahnbögen am Gürtel: das Programm für heute und morgen.",
      },
      en: {
        title: "Chelsea Vienna — Live Gigs & DJ Nights on the Gürtel",
        description:
          "Indie concerts, Britpop and DJ nights at Chelsea under the Gürtel railway arches, Vienna: what's on today and tomorrow.",
      },
    },
    address: "Lerchenfelder Gürtel, U-Bahnbögen 29–30",
    postalCode: "1080",
    district: "Josefstadt",
    about:
      "Das Chelsea in den Stadtbahnbögen am Lerchenfelder Gürtel ist ein Lokal für Indie, Rock und Britpop. Neben Live-Konzerten gibt es DJ-Nächte und Fußballübertragungen.",
    aboutEn:
      "Chelsea, in the railway arches on Lerchenfelder Gürtel, is a venue for indie, rock and Britpop, with live concerts, DJ nights and football screenings.",
    website: "https://www.chelsea.co.at",
  },
  "the-loft": {
    name: "The Loft",
    searchTerm: "The Loft",
    seo: {
      de: {
        title: "The Loft Wien — Partys, Slams & Konzerte",
        description:
          "Konzerte, Poetry Slams, Lesungen und Partys im The Loft am Lerchenfelder Gürtel: das Programm für heute und morgen.",
      },
      en: {
        title: "The Loft Vienna — Parties, Slams & Gigs",
        description:
          "Concerts, poetry slams, readings and parties at The Loft on Lerchenfelder Gürtel, Vienna: what's on today and tomorrow.",
      },
    },
    address: "Lerchenfelder Gürtel 37",
    postalCode: "1160",
    district: "Ottakring",
    about:
      "The Loft am Lerchenfelder Gürtel ist ein Lokal auf mehreren Ebenen mit Konzerten, Poetry Slams, Lesungen und Partys von 90er-Nächten bis Indie.",
    aboutEn:
      "The Loft on Lerchenfelder Gürtel is a multi-level venue with concerts, poetry slams, readings and parties ranging from 90s nights to indie.",
    website: "https://www.theloft.at",
  },
  "das-werk": {
    name: "Das WERK",
    searchTerm: "Das WERK",
    seo: {
      de: {
        title: "Das WERK Wien — Club-Nächte am Donaukanal",
        description:
          "Elektronische Musik und Underground-Kultur im WERK an der Spittelauer Lände: was heute und morgen läuft.",
      },
      en: {
        title: "Das WERK Vienna — Underground Club Culture",
        description:
          "Electronic music and underground culture at Das WERK at Spittelauer Lände on the Danube Canal: what's on today and tomorrow.",
      },
    },
    address: "Spittelauer Lände 12",
    postalCode: "1090",
    district: "Alsergrund",
    about:
      "Das WERK an der Spittelauer Lände ist ein Club- und Kulturort für elektronische Musik und Underground-Kultur, direkt am Donaukanal.",
    aboutEn:
      "Das WERK at Spittelauer Lände is a club and culture space for electronic music and underground culture, right on the Danube Canal.",
    website: "https://www.daswerk.org",
  },
  "grelle-forelle": {
    name: "Grelle Forelle",
    searchTerm: "Grelle Forelle",
    seo: {
      de: {
        title: "Grelle Forelle Wien — Techno-Club Programm",
        description:
          "Techno-Nächte und internationale DJs in der Grelle Forelle an der Spittelauer Lände: das Programm für heute und morgen.",
      },
      en: {
        title: "Grelle Forelle — Techno Club on the Danube Canal",
        description:
          "Techno nights and international DJs at Grelle Forelle at Spittelauer Lände, Vienna: what's on today and tomorrow.",
      },
    },
    address: "Spittelauer Lände 12",
    postalCode: "1090",
    district: "Alsergrund",
    about:
      "Die Grelle Forelle an der Spittelauer Lände ist einer der bekanntesten Techno-Clubs Wiens, mit internationalen Bookings und langen Club-Nächten am Donaukanal.",
    aboutEn:
      "Grelle Forelle at Spittelauer Lände is one of Vienna's best-known techno clubs, with international bookings and long club nights on the Danube Canal.",
    website: "https://www.grelleforelle.com",
  },
  // Venues with official programme feeds (see backend venue-feeds connector)
  "reigen": {
    name: "Reigen",
    searchTerm: "Reigen",
    seo: {
      de: {
        title: "Reigen Wien — Programm, Konzerte & Clubbing heute",
        description:
          "Live-Konzerte, Weltmusik, Latin und Club-Nächte im Reigen in der Hadikgasse (14. Bezirk): das aktuelle Programm für heute und morgen auf der Wien-Karte.",
      },
      en: {
        title: "Reigen Vienna — Live Music, World Music & Club Nights",
        description:
          "Live concerts, world music, Latin and club nights at Reigen in Hadikgasse (14th district): what's on today and tomorrow.",
      },
    },
    address: "Hadikgasse 62",
    postalCode: "1140",
    district: "Penzing",
    about:
      "Das Reigen in der Hadikgasse ist ein Live-Club für Weltmusik, Latin, Jazz, Blues und Singer-Songwriter, dazu kommen Tanz- und Club-Abende.",
    aboutEn:
      "Reigen in Hadikgasse is a live club for world music, Latin, jazz, blues and singer-songwriters, plus dance and club nights.",
    website: "https://www.reigen.at",
  },
  "loop": {
    name: "Loop",
    searchTerm: "Loop",
    seo: {
      de: {
        title: "Loop Bar Wien — Jazz-Sessions & Live-Musik am Gürtel",
        description:
          "Jazz-Sessions, Jams und Live-Musik in der Loop Bar in den U6-Bögen am Lerchenfelder Gürtel: was heute und morgen auf dem Programm steht.",
      },
      en: {
        title: "Loop Bar Vienna — Jazz Sessions & Live Music",
        description:
          "Jazz sessions, jams and live music at Loop Bar in the U6 arches on Lerchenfelder Gürtel: what's on today and tomorrow.",
      },
    },
    address: "Lerchenfelder Gürtel, U-Bahn-Bogen 26–27",
    postalCode: "1080",
    district: "Josefstadt",
    about:
      "Die Loop Bar in den U6-Bögen am Lerchenfelder Gürtel bietet regelmäßige Jazz-Sessions, Jams und Live-Musik, oft bei freier Spende.",
    aboutEn:
      "Loop Bar in the U6 arches on Lerchenfelder Gürtel hosts regular jazz sessions, jams and live music, often pay-what-you-want.",
    website: "https://loop.co.at",
  },
  "mak": {
    name: "MAK – Museum für angewandte Kunst",
    searchTerm: "MAK – Museum",
    seo: {
      de: {
        title: "MAK Wien — Veranstaltungen, Führungen & Eröffnungen",
        description:
          "Führungen, Ausstellungseröffnungen, Vorträge und Workshops im MAK – Museum für angewandte Kunst am Stubenring: die Termine für heute und morgen.",
      },
      en: {
        title: "MAK Vienna — Events, Guided Tours & Openings",
        description:
          "Guided tours, exhibition openings, talks and workshops at the MAK – Museum of Applied Arts on Stubenring: today's and tomorrow's dates.",
      },
    },
    address: "Stubenring 5",
    postalCode: "1010",
    district: "Innere Stadt",
    about:
      "Das MAK – Museum für angewandte Kunst am Stubenring zeigt Design, Architektur und Kunsthandwerk. Neben den Ausstellungen gibt es Führungen, Vorträge, Workshops und Eröffnungen.",
    aboutEn:
      "The MAK – Museum of Applied Arts on Stubenring shows design, architecture and craft. Besides its exhibitions there are guided tours, talks, workshops and openings.",
    website: "https://www.mak.at",
  },
  "kabarett-niedermair": {
    name: "Kabarett Niedermair",
    searchTerm: "Niedermair",
    seo: {
      de: {
        title: "Kabarett Niedermair — Spielplan heute & morgen",
        description:
          "Kabarett und Comedy im Kabarett Niedermair in der Josefstadt: welche Programme heute und morgen gespielt werden, mit Uhrzeit und Lage auf der Karte.",
      },
      en: {
        title: "Kabarett Niedermair — Shows Today & Tomorrow",
        description:
          "Cabaret and comedy at Kabarett Niedermair in Josefstadt: which shows are on today and tomorrow, with times and location on the map.",
      },
    },
    address: "Lenaugasse 1a",
    postalCode: "1080",
    district: "Josefstadt",
    about:
      "Das Kabarett Niedermair in der Josefstadt ist eine der traditionsreichen Kabarettbühnen Wiens. Gespielt werden Programme bekannter und neuer Kabarettist*innen, oft mehrmals pro Woche.",
    aboutEn:
      "Kabarett Niedermair in Josefstadt is one of Vienna's long-standing cabaret stages, with shows by well-known and new cabaret artists, often several nights a week.",
    website: "https://www.niedermair.at",
  },
  "filmmuseum": {
    name: "Österreichisches Filmmuseum",
    searchTerm: "Filmmuseum",
    seo: {
      de: {
        title: "Filmmuseum Wien — Kinoprogramm heute & morgen",
        description:
          "Das aktuelle Kinoprogramm des Österreichischen Filmmuseums in der Albertina: Filmklassiker, Retrospektiven und Reihen für heute und morgen.",
      },
      en: {
        title: "Austrian Film Museum — Screenings Today & Tomorrow",
        description:
          "The current programme of the Austrian Film Museum in the Albertina building: classics, retrospectives and film series today and tomorrow.",
      },
    },
    address: "Augustinerstraße 1",
    postalCode: "1010",
    district: "Innere Stadt",
    about:
      "Das Österreichische Filmmuseum im Gebäude der Albertina zeigt Filmgeschichte im Kino: Retrospektiven, Klassiker, Experimentalfilm und thematische Reihen, viele davon von Filmkopie.",
    aboutEn:
      "The Austrian Film Museum in the Albertina building shows film history on the big screen: retrospectives, classics, experimental film and themed series, many of them from film prints.",
    website: "https://www.filmmuseum.at",
  },
  "sargfabrik": {
    name: "Sargfabrik",
    searchTerm: "Sargfabrik",
    seo: {
      de: {
        title: "Sargfabrik Wien — Konzerte & Kulturprogramm",
        description:
          "Konzerte, Kindervorstellungen und Kultur in der Sargfabrik in Penzing: das Programm für heute und morgen auf der Wien-Karte.",
      },
      en: {
        title: "Sargfabrik Vienna — Concerts & Culture",
        description:
          "Concerts, children's shows and culture at Sargfabrik in Penzing: what's on today and tomorrow on the Vienna map.",
      },
    },
    address: "Goldschlagstraße 169",
    postalCode: "1140",
    district: "Penzing",
    about:
      "Die Sargfabrik ist ein Wohn- und Kulturprojekt in einer ehemaligen Sargfabrik in Penzing. Im Kulturhaus laufen Konzerte von Jazz bis Weltmusik, Kindervorstellungen und Lesungen.",
    aboutEn:
      "Sargfabrik is a housing and culture project in a former coffin factory in Penzing. Its culture house hosts concerts from jazz to world music, children's shows and readings.",
    website: "https://sargfabrik.at",
  },
};
