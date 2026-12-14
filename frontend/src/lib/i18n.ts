export type Language = 'de' | 'en';

export interface Translations {
  appTitle: string;
  appSubtitle: string;
  eyebrow: string;
  pwaBadge: string;
  mapTitle: string;
  mapSubtitle: string;
  locateMe: string;
  locating: string;
  locationActive: string;
  locationDenied: string;
  locationUnsupported: string;
  myLocation: string;
  locationPrivacyNotice: string;
  
  // Consent modal
  consentTitle: string;
  consentDescription: string;
  consentPrivacyPoint1: string;
  consentPrivacyPoint2: string;
  consentPrivacyPoint3: string;
  consentAllow: string;
  consentDecline: string;

  // Time & Status Badges
  statusLive: string;
  statusUpcoming: (time: string) => string;
  statusTomorrowUpcoming: (time: string) => string;
  statusTomorrow: string;
  statusConcluded: string;
  statsNow: string;
  statsLater: string;
  statsTomorrow: string;
  eventsTodayNotice: string;

  // Filters
  filterCategory: string;
  filterAllCategories: string;
  filterToday: string;
  filterTomorrow: string;
  filterFree: string;
  badgeFree: string;
  filterMusic: string;
  filterCulture: string;
  filterSports: string;
  filterCulinary: string;
  filterNightlife: string;
  filterFamily: string;
  toggleConcluded: string;
  toggleConcludedHint: string;
  toggleHideMultiDay: string;
  toggleHideMultiDayHint: string;
  searchPlaceholder: string;

  // Events list
  eventsTitle: string;
  eventsTomorrowTitle: string;
  eventsCount: string;
  eventsTomorrowCount: string;
  noEvents: string;
  distanceAway: (km: number) => string;
  showDetails: string;
  shareEvent: string;
  shareSuccess: string;
  timeUnknown: string;
  startsAt: string;
  endsAt: string;
  externalLink: string;
  venueDefault: string;
  loadingEvents: string;
  errorLoading: string;

  // Support & Donation Callout Card
  supportCardTitle: string;
  supportCardDesc: string;
  supportCardButton: string;
  
  // Footer & Impressum / Privacy Modal
  imprint: string;
  privacyPolicy: string;
  imprintTitle: string;
  imprintText: string;
  privacyTitle: string;
  privacyText: string;
  close: string;
}

export const translations: Record<Language, Translations> = {
  de: {
    appTitle: "WienWasGeht",
    appSubtitle: "Events & Kultur heute in Wien",
    eyebrow: "WienWasGeht",
    pwaBadge: "Datensparsamer Live-Standort",
    mapTitle: "Kartenansicht Wien",
    mapSubtitle: "Zentriert auf Wien (48.2082° N, 16.3738° E) mit lokaler Distanzberechnung.",
    locateMe: "Mein Standort",
    locating: "Ortung läuft...",
    locationActive: "Standort aktiv",
    locationDenied: "Standort deaktiviert (Zentrum Wien)",
    locationUnsupported: "Standortermittlung nicht unterstützt",
    myLocation: "Ihr Standort",
    locationPrivacyNotice: "Wird ausschließlich lokal auf Ihrem Gerät verarbeitet.",

    consentTitle: "Standort für Wiener Events teilen",
    consentDescription: "Möchten Sie Ihren Standort freigeben, um tagesaktuelle Events in Ihrer direkten Wiener Umgebung nach Distanz sortiert zu sehen?",
    consentPrivacyPoint1: "Datenschutz: Ihre Koordinaten bleiben nur auf Ihrem Gerät.",
    consentPrivacyPoint2: "Kein Server-Upload: Ihr Standort wird niemals an unsere Server übertragen (DSGVO-konform / NFR-401).",
    consentPrivacyPoint3: "Freiwillig: Sie können die Karte auch ohne Freigabe uneingeschränkt nutzen.",
    consentAllow: "Standort freigeben",
    consentDecline: "Ohne Standort fortfahren",

    statusLive: "JETZT",
    statusUpcoming: (time: string) => (time ? `HEUTE (ab ${time})` : "HEUTE"),
    statusTomorrowUpcoming: (time: string) => (time ? `MORGEN (ab ${time})` : "MORGEN"),
    statusTomorrow: "MORGEN",
    statusConcluded: "HEUTE BEENDET",
    statsNow: "Jetzt",
    statsLater: "Später",
    statsTomorrow: "Morgen",
    eventsTodayNotice: "Zeigt tagesaktuelle Veranstaltungen in Wien.",

    filterCategory: "Kategorie",
    filterAllCategories: "Alle",
    filterToday: "Heute",
    filterTomorrow: "Morgen",
    filterFree: "Eintritt frei",
    badgeFree: "EINTRITT FREI",
    filterMusic: "Musik",
    filterCulture: "Kultur",
    filterSports: "Sport",
    filterCulinary: "Kulinarik",
    filterNightlife: "Nightlife",
    filterFamily: "Familie",
    toggleConcluded: "Beendete Events von heute anzeigen",
    toggleConcludedHint: "Zeigt auch heute bereits vorübergegangene Programmpunkte an (FR-303).",
    toggleHideMultiDay: "Dauerevents ausblenden",
    toggleHideMultiDayHint: "Blendet mehrtägige Ausstellungen und Dauerveranstaltungen aus.",
    searchPlaceholder: "Event oder Location suchen...",

    eventsTitle: "Events heute",
    eventsTomorrowTitle: "Events morgen",
    eventsCount: "Events heute in Wien",
    eventsTomorrowCount: "Events morgen in Wien",
    noEvents: "Keine Events für die gewählten Kriterien gefunden.",
    distanceAway: (km: number) => `${km.toFixed(1)} km entfernt`,
    showDetails: "Details anzeigen",
    shareEvent: "Event teilen",
    shareSuccess: "Link in die Zwischenablage kopiert!",
    timeUnknown: "Uhrzeit unbekannt",
    startsAt: "Beginn",
    endsAt: "Ende",
    externalLink: "Offizielle Website & Tickets",
    venueDefault: "Wien",
    loadingEvents: "Lade Events...",
    errorLoading: "Fehler beim Laden der Events",

    supportCardTitle: "Gefällt dir WienWasGeht?",
    supportCardDesc: "WienWasGeht ist 100% werbefrei und unabhängig. Wenn wir dir bei der Abendplanung helfen, spendier uns gern ein Bier!",
    supportCardButton: "Bier spendieren",

    imprint: "Impressum",
    privacyPolicy: "Datenschutz",
    imprintTitle: "Impressum & Offenlegung",
    imprintText: "Angaben gemäß § 5 ECG, § 25 Mediengesetz und Gewerbeordnung:\n\nMedieninhaber & Betreiber:\nDipl.-Ing. Valentin Schnabl\nMargaretenstraße 89/2\n1050 Wien, Österreich\nGewerbenummer (GISA): 40023236\nWebsite: https://valentin-schnabl.at\nE-Mail: simplyycoding@gmail.com\n\nProjektgegenstand:\nWienWasGeht ist eine nicht-kommerzielle Plattform zur tagesaktuellen Entdeckung und übersichtlichen Visualisierung von Kultur-, Musik-, Club- und Freizeitveranstaltungen im Großraum Wien.\n\nIntegrierte Datenquellen & Provider:\n• Stadt Wien Open Government Data (data.wien.gv.at / search.wien.gv.at)\n• Eventfrog Wien (eventfrog.at)\n• Eventbrite Wien (eventbrite.com)\n• Ticketmaster Österreich (ticketmaster.at)\n• events.at (events.at/wien)\n• Goodnight.at (goodnight.at)\n• Resident Advisor Wien (ra.co/events/at/vienna)\n• ohschonhell.at (ohschonhell.at)\n• Capeet Wien (capeet.com)\n• eintrittfrei.at (eintrittfrei.at)\n• Kultursommer Wien (kultursommer.wien)\n• Luma Wien (lu.ma/vienna)\n• Wiener Club-Programme (Flex, The Loft, Chelsea)\n• Offizielle Programm-Feeds der Veranstalter (Reigen, Loop, MAK, Kabarett Niedermair, Österreichisches Filmmuseum, Sargfabrik)\n• WARDA Wien (warda.at)\n\nHinweis für Veranstalter & Urheber (Notice & Takedown):\nSollten Sie als Veranstalter, Urheber oder Plattformbetreiber mit der Nennung, Verlinkung oder Anzeige einer Veranstaltung nicht einverstanden sein oder eine Korrektur/Entfernung wünschen, genügt eine formlose E-Mail an simplyycoding@gmail.com. Wir werden die betreffenden Daten umgehend und unbürokratisch offline nehmen.",
    privacyTitle: "Datenschutzerklärung (DSGVO)",
    privacyText: "Der Schutz Ihrer Privatsphäre hat für uns höchste Priorität. Diese Website wird datensparsam und ohne Werbetracking betrieben:\n\n1. Standortdaten (GPS / Geolocation):\nDie Standortfreigabe ist vollkommen freiwillig. Ihre GPS-Koordinaten verbleiben ausschließlich lokal in Ihrem Browser (Client-Side) zur Entfernungsberechnung und werden niemals an unsere Server übertragen oder dort gespeichert (Art. 6 Abs. 1 lit. a DSGVO).\n\n2. Hosting & Reichweitenmessung (Vercel Web Analytics):\nZur technischen Bereitstellung, Performance-Optimierung und anonymen Reichweitenmessung nutzen wir die datenschutzfreundliche Infrastruktur von Vercel Inc. Es werden keine Tracking-Cookies gesetzt und keine personenbezogenen Besucherprofile erstellt. IP-Adressen werden automatisch anonymisiert.\n\n3. Kartendienst (Esri):\nDie Kartenkacheln werden direkt von Servern der Esri Inc. (USA) geladen (server.arcgisonline.com). Dabei wird Ihre IP-Adresse technisch bedingt an Esri übertragen. Rechtsgrundlage ist unser berechtigtes Interesse an der Darstellung der Karte (Art. 6 Abs. 1 lit. f DSGVO).\n\n4. Event-Bilder:\nVorschaubilder einzelner Veranstaltungen werden direkt von den Servern der jeweiligen Quelle geladen (z. B. Resident Advisor, Eventbrite). Dabei wird Ihre IP-Adresse an diese Anbieter übertragen.\n\n5. Schriften & Icons:\nSchriftarten und Icons werden von unserem eigenen Server ausgeliefert. Es findet keine Verbindung zu Google Fonts oder anderen CDNs statt.\n\n6. Externe Links:\nBeim Klick auf Ticket- oder Veranstalter-Links gelten die Datenschutzbestimmungen der jeweiligen Anbieter.\n\n7. Ihre Rechte:\nSie haben das Recht auf Auskunft, Berichtigung oder Löschung Ihrer Daten. Kontakt: simplyycoding@gmail.com.",
    close: "Schließen",
  },
  en: {
    appTitle: "WienWasGeht",
    appSubtitle: "Today's events & culture in Vienna",
    eyebrow: "WienWasGeht",
    pwaBadge: "Privacy-Preserving Location",
    mapTitle: "Vienna Map View",
    mapSubtitle: "Centered on Vienna (48.2082° N, 16.3738° E) with local proximity awareness.",
    locateMe: "My Location",
    locating: "Locating...",
    locationActive: "Location Active",
    locationDenied: "Location Off (Vienna Center)",
    locationUnsupported: "Geolocation not supported",
    myLocation: "Your Location",
    locationPrivacyNotice: "Processed strictly locally on your device.",

    consentTitle: "Share Location for Vienna Events",
    consentDescription: "Would you like to share your location to view nearby events happening in Vienna today?",
    consentPrivacyPoint1: "Privacy Protection: Coordinates stay on your device.",
    consentPrivacyPoint2: "No Server Upload: Your location is never sent to our servers (GDPR / NFR-401).",
    consentPrivacyPoint3: "Optional: You can proceed using standard Vienna map view.",
    consentAllow: "Share My Location",
    consentDecline: "Continue Without Location",

    statusLive: "NOW",
    statusUpcoming: (time: string) => (time ? `TODAY (from ${time})` : "TODAY"),
    statusTomorrowUpcoming: (time: string) => (time ? `TOMORROW (from ${time})` : "TOMORROW"),
    statusTomorrow: "TOMORROW",
    statusConcluded: "ENDED TODAY",
    statsNow: "Now",
    statsLater: "Later",
    statsTomorrow: "Tomorrow",
    eventsTodayNotice: "Showing events happening in Vienna.",

    filterCategory: "Category",
    filterAllCategories: "All",
    filterToday: "Today",
    filterTomorrow: "Tomorrow",
    filterFree: "Free Entry",
    badgeFree: "FREE ENTRY",
    filterMusic: "Music",
    filterCulture: "Culture",
    filterSports: "Sports",
    filterCulinary: "Culinary",
    filterNightlife: "Nightlife",
    filterFamily: "Family",
    toggleConcluded: "Show past events from today",
    toggleConcludedHint: "Shows events that have already concluded earlier today (FR-303).",
    toggleHideMultiDay: "Hide multi-day events",
    toggleHideMultiDayHint: "Hides long-running exhibitions and multi-day programs.",
    searchPlaceholder: "Search event or venue name...",

    eventsTitle: "Events Today",
    eventsTomorrowTitle: "Events Tomorrow",
    eventsCount: "events today in Vienna",
    eventsTomorrowCount: "events tomorrow in Vienna",
    noEvents: "No events found matching your criteria.",
    distanceAway: (km: number) => `${km.toFixed(1)} km away`,
    showDetails: "View Details",
    shareEvent: "Share Event",
    shareSuccess: "Link copied to clipboard!",
    timeUnknown: "Time unknown",
    startsAt: "Starts",
    endsAt: "Ends",
    externalLink: "Official Website & Tickets",
    venueDefault: "Vienna",
    loadingEvents: "Loading events...",
    errorLoading: "Error loading event data",

    supportCardTitle: "Enjoying WienWasGeht?",
    supportCardDesc: "WienWasGeht is 100% ad-free & independent. If we helped you find plans, buy us a beer!",
    supportCardButton: "Buy us a beer",

    imprint: "Imprint",
    privacyPolicy: "Privacy Policy",
    imprintTitle: "Legal Notice & Imprint",
    imprintText: "Legal Notice pursuant to § 5 Austrian E-Commerce Act (ECG) and § 25 Media Act:\n\nMedia Owner & Operator:\nDipl.-Ing. Valentin Schnabl\nMargaretenstraße 89/2\n1050 Vienna, Austria\nTrade License / GISA Reg. No.: 40023236\nWebsite: https://valentin-schnabl.at\nEmail: simplyycoding@gmail.com\n\nProject Scope:\nWienWasGeht is a non-commercial community platform for discovering and visualizing daily cultural, music, nightlife, and leisure events in the greater Vienna area.\n\nIntegrated Data Sources & Providers:\n• City of Vienna Open Government Data (data.wien.gv.at / search.wien.gv.at)\n• Eventfrog Vienna (eventfrog.at)\n• Eventbrite Vienna (eventbrite.com)\n• Ticketmaster Austria (ticketmaster.at)\n• events.at (events.at/wien)\n• Goodnight.at (goodnight.at)\n• Resident Advisor Vienna (ra.co/events/at/vienna)\n• ohschonhell.at (ohschonhell.at)\n• Capeet Vienna (capeet.com)\n• eintrittfrei.at (eintrittfrei.at)\n• Kultursommer Vienna (kultursommer.wien)\n• Luma Vienna (lu.ma/vienna)\n• Vienna Club Feeds (Flex, The Loft, Chelsea)\n• Official venue programme feeds (Reigen, Loop, MAK, Kabarett Niedermair, Austrian Film Museum, Sargfabrik)\n• WARDA Vienna (warda.at)\n\nNotice for Organizers & Rightsholders (Notice & Takedown):\nIf you are an event organizer, copyright holder, or platform operator and wish to have an event listing removed or updated, please send an email to simplyycoding@gmail.com. We will promptly remove the entries without delay.",
    privacyTitle: "Privacy Policy (GDPR)",
    privacyText: "Protecting your privacy is our highest priority. This service is operated with data minimization and without advertising trackers:\n\n1. Location Data (GPS / Geolocation):\nSharing your location is entirely optional. Your GPS coordinates remain strictly local inside your browser for distance calculations and are never transmitted to or stored on our servers (Art. 6(1)(a) GDPR).\n\n2. Hosting & Analytics (Vercel Web Analytics):\nFor hosting, speed optimization, and anonymous traffic measurement, we utilize Vercel Inc. No tracking cookies are used, and no individual visitor profiles are created. IP addresses are anonymized automatically.\n\n3. Map Service (Esri):\nMap tiles are loaded directly from servers of Esri Inc. (USA) (server.arcgisonline.com), which technically requires transmitting your IP address to Esri. The legal basis is our legitimate interest in displaying the map (Art. 6(1)(f) GDPR).\n\n4. Event Images:\nPreview images of individual events are loaded directly from the servers of the respective source (e.g. Resident Advisor, Eventbrite), which transmits your IP address to these providers.\n\n5. Fonts & Icons:\nFonts and icons are served from our own server. No connection is made to Google Fonts or other CDNs.\n\n6. External Links:\nWhen following ticket or venue links, the privacy policies of the respective external providers apply.\n\n7. Your Rights:\nYou have the right to request access, correction, or deletion of data. Contact: simplyycoding@gmail.com.",
    close: "Close",
  },
};

export function normalizeCategory(cat?: string | null): string {
  if (!cat) return "Culture";
  const c = cat.toLowerCase().trim();
  if (c === "music" || c === "musik" || c === "konzert") return "Music";
  if (c === "nightlife" || c === "party" || c === "clubbing" || c === "rave") return "Nightlife";
  if (c === "culture" || c === "kultur" || c === "theater" || c === "kunst" || c === "general") return "Culture";
  if (c === "sports" || c === "sport" || c === "fitness") return "Sports";
  if (c === "culinary" || c === "kulinarik" || c === "food") return "Culinary";
  if (c === "family" || c === "familie" || c === "kinder") return "Family";
  return "Culture";
}

export function getCategoryLabel(category?: string | null, language: Language = "de"): string {
  const norm = normalizeCategory(category);
  const t = translations[language];
  switch (norm) {
    case "Music":
      return t.filterMusic;
    case "Nightlife":
      return t.filterNightlife;
    case "Culture":
      return t.filterCulture;
    case "Family":
      return t.filterFamily;
    case "Sports":
      return t.filterSports;
    case "Culinary":
      return t.filterCulinary;
    default:
      return t.filterCulture;
  }
}

export function getCategoryIcon(category?: string | null): string {
  const norm = normalizeCategory(category);
  switch (norm) {
    case "Music":
      return "fa-music";
    case "Nightlife":
      return "fa-martini-glass-citrus";
    case "Culture":
      return "fa-palette";
    case "Family":
      return "fa-people-roof";
    case "Sports":
      return "fa-person-running";
    case "Culinary":
      return "fa-utensils";
    default:
      return "fa-shapes";
  }
}
