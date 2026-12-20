/**
 * Where each event comes from, shown as "Quelle: …" on the event. Credits the
 * organisers and platforms whose data we show, and fulfils the CC BY 4.0
 * attribution for City of Vienna open data.
 */
export interface EventSource {
  de: string;
  en: string;
  /** Licence that requires attribution, if any */
  license?: { name: string; url: string };
}

export const EVENT_SOURCES: Record<string, EventSource> = {
  STADT_WIEN: {
    de: "Stadt Wien – data.wien.gv.at",
    en: "City of Vienna – data.wien.gv.at",
    license: { name: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/deed.de" },
  },
  EVENTFROG: { de: "Eventfrog", en: "Eventfrog" },
  EVENTBRITE: { de: "Eventbrite", en: "Eventbrite" },
  TICKETMASTER: { de: "Ticketmaster", en: "Ticketmaster" },
  EVENTS_AT: { de: "events.at", en: "events.at" },
  GOODNIGHT: { de: "goodnight.at", en: "goodnight.at" },
  RESIDENT_ADVISOR: { de: "Resident Advisor", en: "Resident Advisor" },
  CAPEET: { de: "Capeet", en: "Capeet" },
  OH_SCHON_HELL: { de: "ohschonhell.at", en: "ohschonhell.at" },
  EINTRITT_FREI: { de: "eintrittfrei.at", en: "eintrittfrei.at" },
  KULTURSOMMER: { de: "Kultursommer Wien", en: "Kultursommer Wien" },
  LUMA: { de: "Luma", en: "Luma" },
  WARDA: { de: "WARDA", en: "WARDA" },
  BEWEGT_IM_PARK: { de: "Bewegt im Park", en: "Bewegt im Park" },
  WIENLAEUFT: { de: "Wienläuft", en: "Wienläuft" },
  RAUSGEGANGEN: { de: "Rausgegangen", en: "Rausgegangen" },
  VIENNA_CLUBS: { de: "Website des Veranstaltungsorts", en: "Venue website" },
  VENUE_FEEDS: { de: "Programm des Veranstaltungsorts", en: "Venue programme" },
};

export function getEventSource(provider: string | null | undefined): EventSource | null {
  if (!provider) return null;
  return EVENT_SOURCES[provider] ?? null;
}
