import { LOCATIONS_CONFIG } from "./events";
import { splitLanguagePath } from "./routing";
import type { Language } from "./i18n";

export interface PageCopyInput {
  pathname: string;
  category: string; // "all" or a category key like "Nightlife"
  onlyFree: boolean;
  quickFilter: "all" | "live" | "tomorrow";
  language: Language;
}

export interface PageCopy {
  heading: string;
  intro: string;
}

const CATEGORY_COPY: Record<
  string,
  { de: { name: string; intro: string }; en: { name: string; intro: string } }
> = {
  Music: {
    de: {
      name: "Konzerte & Live-Musik",
      intro:
        "Rock, Indie, Jazz, Klassik und Singer-Songwriter: alle Konzerte und Gigs in Wien mit Uhrzeit, Location und Lage auf der Karte.",
    },
    en: {
      name: "Concerts & live music",
      intro:
        "Rock, indie, jazz, classical and singer-songwriter gigs: every concert in Vienna with time, venue and location on the map.",
    },
  },
  Nightlife: {
    de: {
      name: "Clubs & Partys",
      intro:
        "Techno, House, Hip-Hop und DJ-Nächte: alle Club-Events und Partys in Wien auf einen Blick.",
    },
    en: {
      name: "Clubs & parties",
      intro:
        "Techno, house, hip-hop and DJ nights: every club night and party in Vienna at a glance.",
    },
  },
  Culture: {
    de: {
      name: "Kultur, Theater & Ausstellungen",
      intro:
        "Theater, Kabarett, Lesungen, Vernissagen und Ausstellungen: das Kulturprogramm in Wien auf der Karte.",
    },
    en: {
      name: "Culture, theatre & exhibitions",
      intro:
        "Theatre, cabaret, readings, openings and exhibitions: Vienna's culture programme on the map.",
    },
  },
  Family: {
    de: {
      name: "Familie & Kinder",
      intro:
        "Kindertheater, Workshops, Feste und Ausflüge: Veranstaltungen für Familien und Kinder in Wien.",
    },
    en: {
      name: "Family & kids",
      intro:
        "Children's theatre, workshops, festivals and outings: family-friendly events in Vienna.",
    },
  },
  Sports: {
    de: {
      name: "Sport & Bewegung",
      intro:
        "Laufevents, Outdoor-Training, Yoga im Park und Turniere: Sport-Events in Wien zum Mitmachen.",
    },
    en: {
      name: "Sports & fitness",
      intro:
        "Runs, outdoor training, yoga in the park and tournaments: sports events in Vienna to join.",
    },
  },
  Culinary: {
    de: {
      name: "Food & Märkte",
      intro:
        "Street-Food-Märkte, Food-Festivals und Verkostungen: kulinarische Events in Wien.",
    },
    en: {
      name: "Food & markets",
      intro:
        "Street food markets, food festivals and tastings: culinary events in Vienna.",
    },
  },
};

function venueFromPath(rawPathname: string) {
  const pathname = splitLanguagePath(rawPathname).path;
  if (!pathname.startsWith("/venue/")) return undefined;
  const slug = pathname.replace("/venue/", "").replace(/\/$/, "");
  return LOCATIONS_CONFIG[slug];
}

/**
 * Visible page heading (the page's H1) and a short intro, derived from the
 * current route and active filters, so the heading always matches what is shown.
 */
export function getPageCopy({
  pathname,
  category,
  onlyFree,
  quickFilter,
  language,
}: PageCopyInput): PageCopy {
  const de = language === "de";
  const when =
    quickFilter === "tomorrow" ? (de ? "morgen" : "tomorrow") : de ? "heute" : "today";
  const city = de ? "in Wien" : "in Vienna";

  const venue = venueFromPath(pathname);
  if (venue) {
    return {
      heading: de
        ? `${venue.name}: Programm heute & morgen`
        : `${venue.name}: what's on today & tomorrow`,
      intro: de
        ? `Alle Events im Programm von ${venue.name} für heute und morgen, mit Uhrzeit und Lage auf der Karte.`
        : `Every event on the ${venue.name} programme for today and tomorrow, with times and location on the map.`,
    };
  }

  const categoryCopy = CATEGORY_COPY[category]?.[language];
  if (categoryCopy) {
    const free = onlyFree ? (de ? " (gratis)" : " (free entry)") : "";
    return {
      heading: de
        ? `${categoryCopy.name} ${when} ${city}${free}`
        : `${categoryCopy.name} ${city} ${when}${free}`,
      intro: categoryCopy.intro,
    };
  }

  if (onlyFree) {
    return {
      heading: de ? `Gratis Events ${when} ${city}` : `Free events ${city} ${when}`,
      intro: de
        ? "Wien muss nicht teuer sein: alle Events mit freiem Eintritt, von Konzerten und Ausstellungen bis zu Open Airs und Festen."
        : "Vienna doesn't have to be expensive: every event with free entry, from concerts and exhibitions to open-airs and street festivals.",
    };
  }

  if (quickFilter === "tomorrow") {
    return {
      heading: de ? "Events morgen in Wien" : "Events in Vienna tomorrow",
      intro: de
        ? "Plan deinen Tag: alle Konzerte, Partys, Theater und Ausstellungen, die morgen in Wien stattfinden."
        : "Plan your day: every concert, party, play and exhibition happening in Vienna tomorrow.",
    };
  }

  return {
    heading: de
      ? "Events heute in Wien: Konzerte, Partys & Kultur"
      : "Events in Vienna today: concerts, parties & culture",
    intro: de
      ? "Alles, was heute in Wien los ist, gesammelt aus 17 Quellen und laufend aktualisiert. Filtere nach Kategorie, freiem Eintritt oder dem, was gerade läuft."
      : "Everything happening in Vienna today, collected from 17 sources and updated continuously. Filter by category, free entry or what's on right now.",
  };
}
