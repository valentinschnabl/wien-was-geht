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
    imprintText: "Angaben gemäß § 5 E-Commerce-Gesetz (ECG) und Offenlegung gemäß § 25 Mediengesetz\n\nMedieninhaber & Betreiber:\nDipl.-Ing. Valentin Schnabl\nMargaretenstraße 89/2\n1050 Wien, Österreich\nE-Mail: simplyycoding@gmail.com\nWebsite: https://valentin-schnabl.at\n\nGewerberechtliche Angaben:\nGISA-Zahl: 40023236\nMitglied der Wirtschaftskammer Wien\nGewerbebehörde: Magistrat der Stadt Wien\nAnwendbare Rechtsvorschriften: Gewerbeordnung, abrufbar unter https://www.ris.bka.gv.at\n\nGrundlegende Richtung (Blattlinie):\nWienWasGeht ist eine nicht-kommerzielle Plattform zur tagesaktuellen Entdeckung und übersichtlichen Darstellung von Kultur-, Musik-, Club- und Freizeitveranstaltungen in Wien.\n\nDatenquellen:\n• Stadt Wien – data.wien.gv.at (Lizenz: CC BY 4.0, https://creativecommons.org/licenses/by/4.0/deed.de)\n• Eventfrog (eventfrog.at)\n• Eventbrite (eventbrite.com)\n• Ticketmaster Österreich (ticketmaster.at)\n• events.at\n• goodnight.at\n• Resident Advisor (ra.co)\n• ohschonhell.at\n• Capeet (capeet.com)\n• eintrittfrei.at\n• Kultursommer Wien (kultursommer.wien)\n• Luma (lu.ma)\n• WARDA Wien (warda.at)\n• Programme der Veranstaltungsorte (u. a. Flex, The Loft, Chelsea, Reigen, Loop, MAK, Kabarett Niedermair, Österreichisches Filmmuseum, Sargfabrik)\nBeschreibungen werden nur als kurzer Auszug angezeigt; jede Veranstaltung verlinkt auf ihre Originalquelle.\n\nHinweis für Veranstalter & Urheber (Notice & Takedown):\nSollten Sie als Veranstalter, Urheber oder Plattformbetreiber mit der Nennung, Verlinkung oder Anzeige einer Veranstaltung nicht einverstanden sein oder eine Korrektur wünschen, genügt eine formlose E-Mail an simplyycoding@gmail.com. Wir nehmen die betreffenden Daten umgehend offline.\n\nHaftung:\nAlle Angaben zu Veranstaltungen stammen von den genannten Quellen und werden automatisch übernommen. Für Richtigkeit, Vollständigkeit und Aktualität (z. B. Uhrzeiten, Preise, freier Eintritt) wird keine Gewähr übernommen; maßgeblich sind die Angaben der Veranstalter.",
    privacyTitle: "Datenschutzerklärung (DSGVO)",
    privacyText: "Diese Datenschutzerklärung informiert Sie gemäß Art. 13 DSGVO darüber, welche Daten beim Besuch von WienWasGeht verarbeitet werden. WienWasGeht verwendet keine Werbe- oder Tracking-Cookies, erstellt keine Nutzerprofile und bietet weder Benutzerkonten noch Formulare an.\n\n1. Verantwortlicher:\nDipl.-Ing. Valentin Schnabl, Margaretenstraße 89/2, 1050 Wien, Österreich\nE-Mail: simplyycoding@gmail.com\n\n2. Hosting der Website (Vercel):\nDie Website wird von Vercel Inc. (USA) bereitgestellt. Beim Aufruf verarbeitet Vercel technisch notwendige Daten wie IP-Adresse, Zeitpunkt, aufgerufene Seite und Browser-Informationen, um die Seite auszuliefern und vor Missbrauch zu schützen. Diese Server-Logs werden vom Anbieter nur befristet gespeichert. Rechtsgrundlage ist unser berechtigtes Interesse an einem sicheren und stabilen Betrieb (Art. 6 Abs. 1 lit. f DSGVO).\n\n3. Reichweitenmessung (Vercel Web Analytics & Speed Insights):\nWir werten Seitenaufrufe und Ladezeiten in zusammengefasster Form aus, um die Website zu verbessern. Dabei werden keine Cookies gesetzt und keine Profile über mehrere Besuche hinweg gebildet. Rechtsgrundlage ist unser berechtigtes Interesse an der Verbesserung des Angebots (Art. 6 Abs. 1 lit. f DSGVO).\n\n4. Abruf der Veranstaltungsdaten (Render & Cloudflare):\nIhr Browser lädt Veranstaltungsdaten von unserer Schnittstelle (wasgehtwien.onrender.com). Diese wird bei Render Services, Inc. (USA) betrieben und über das Netzwerk von Cloudflare, Inc. (USA) ausgeliefert; dabei werden Ihre IP-Adresse und technische Verbindungsdaten verarbeitet. Zum Schutz vor Überlastung zählen wir Anfragen je IP-Adresse kurzzeitig im Arbeitsspeicher (höchstens eine Minute, keine dauerhafte Speicherung). Rechtsgrundlage ist unser berechtigtes Interesse an einem sicheren Betrieb (Art. 6 Abs. 1 lit. f DSGVO).\n\n5. Kartendienst (Esri):\nDie Kartenkacheln werden direkt von Servern der Esri Inc. (USA) geladen (server.arcgisonline.com). Dabei wird Ihre IP-Adresse technisch bedingt an Esri übertragen. Rechtsgrundlage ist unser berechtigtes Interesse an der Darstellung der Karte (Art. 6 Abs. 1 lit. f DSGVO).\n\n6. Event-Bilder:\nVorschaubilder einzelner Veranstaltungen werden direkt von den Servern der jeweiligen Quelle geladen (z. B. Resident Advisor, Eventbrite). Dabei wird Ihre IP-Adresse an diese Anbieter übertragen. Rechtsgrundlage ist unser berechtigtes Interesse an einer anschaulichen Darstellung (Art. 6 Abs. 1 lit. f DSGVO).\n\n7. Standortdaten (GPS / Geolocation):\nDie Standortfreigabe erfolgt nur mit Ihrer Zustimmung über die Abfrage Ihres Browsers und ist freiwillig. Ihre Koordinaten bleiben ausschließlich in Ihrem Browser und werden nur zur Entfernungsberechnung verwendet; sie werden nie an uns übertragen oder gespeichert. Rechtsgrundlage ist Ihre Einwilligung (Art. 6 Abs. 1 lit. a DSGVO), die Sie jederzeit in den Browser-Einstellungen widerrufen können.\n\n8. Lokale Speicherung im Browser:\nWenn Sie das dunkle Design einschalten, wird diese Einstellung im lokalen Speicher Ihres Browsers abgelegt (localStorage, Schlüssel „wienwasgeht_theme“). Sie verlässt Ihr Gerät nicht. Dies ist für die von Ihnen gewünschte Funktion unbedingt erforderlich (§ 165 Abs. 3 TKG 2021).\n\n9. Schriften & Icons:\nSchriftarten und Icons werden von unserem eigenen Server ausgeliefert. Es findet keine Verbindung zu Google Fonts oder anderen CDNs statt.\n\n10. Externe Links:\nBeim Klick auf Ticket-, Veranstalter- oder Spendenlinks (z. B. Buy Me a Coffee) verlassen Sie WienWasGeht; dort gelten die Datenschutzbestimmungen der jeweiligen Anbieter.\n\n11. Datenübermittlung in die USA:\nVercel, Render, Cloudflare und Esri haben ihren Sitz in den USA. Die Übermittlung erfolgt auf Grundlage des Angemessenheitsbeschlusses der EU-Kommission zum EU-US Data Privacy Framework, soweit der jeweilige Anbieter danach zertifiziert ist, ansonsten auf Grundlage der Standardvertragsklauseln der EU-Kommission (Art. 46 Abs. 2 lit. c DSGVO).\n\n12. Ihre Rechte:\nSie haben das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch gegen Verarbeitungen auf Grundlage berechtigter Interessen (Art. 21). Eine Einwilligung können Sie jederzeit mit Wirkung für die Zukunft widerrufen (Art. 7 Abs. 3). Wenden Sie sich dafür an simplyycoding@gmail.com.\nSie haben außerdem das Recht, sich bei der Österreichischen Datenschutzbehörde zu beschweren: https://www.dsb.gv.at",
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
    imprintText: "Information pursuant to § 5 Austrian E-Commerce Act (ECG) and disclosure pursuant to § 25 Austrian Media Act\n\nMedia owner & operator:\nDipl.-Ing. Valentin Schnabl\nMargaretenstraße 89/2\n1050 Vienna, Austria\nEmail: simplyycoding@gmail.com\nWebsite: https://valentin-schnabl.at\n\nTrade information:\nGISA number: 40023236\nMember of the Vienna Chamber of Commerce (Wirtschaftskammer Wien)\nTrade authority: Magistrat der Stadt Wien\nApplicable regulations: Austrian Trade Act (Gewerbeordnung), available at https://www.ris.bka.gv.at\n\nEditorial line:\nWienWasGeht is a non-commercial platform for discovering and clearly presenting culture, music, club and leisure events in Vienna, day by day.\n\nData sources:\n• City of Vienna – data.wien.gv.at (licence: CC BY 4.0, https://creativecommons.org/licenses/by/4.0/)\n• Eventfrog (eventfrog.at)\n• Eventbrite (eventbrite.com)\n• Ticketmaster Austria (ticketmaster.at)\n• events.at\n• goodnight.at\n• Resident Advisor (ra.co)\n• ohschonhell.at\n• Capeet (capeet.com)\n• eintrittfrei.at\n• Kultursommer Wien (kultursommer.wien)\n• Luma (lu.ma)\n• WARDA Vienna (warda.at)\n• Venue programmes (incl. Flex, The Loft, Chelsea, Reigen, Loop, MAK, Kabarett Niedermair, Austrian Film Museum, Sargfabrik)\nDescriptions are shown as short excerpts only; every event links to its original source.\n\nNotice for organisers & rights holders (notice & takedown):\nIf you are an organiser, rights holder or platform operator and do not agree with an event being named, linked or displayed, or would like a correction, an informal email to simplyycoding@gmail.com is enough. We will take the data offline promptly.\n\nLiability:\nAll event details come from the sources listed above and are imported automatically. We do not guarantee that they are correct, complete or up to date (e.g. times, prices, free entry); the organisers' information is authoritative.",
    privacyTitle: "Privacy Policy (GDPR)",
    privacyText: "This privacy policy explains, in accordance with Art. 13 GDPR, which data is processed when you visit WienWasGeht. WienWasGeht uses no advertising or tracking cookies, builds no user profiles and offers no user accounts or forms.\n\n1. Controller:\nDipl.-Ing. Valentin Schnabl, Margaretenstraße 89/2, 1050 Vienna, Austria\nEmail: simplyycoding@gmail.com\n\n2. Website hosting (Vercel):\nThe website is served by Vercel Inc. (USA). When you visit, Vercel processes technically necessary data such as your IP address, time, requested page and browser information in order to deliver the page and protect it against abuse. These server logs are kept by the provider for a limited time only. The legal basis is our legitimate interest in secure and stable operation (Art. 6(1)(f) GDPR).\n\n3. Audience measurement (Vercel Web Analytics & Speed Insights):\nWe evaluate page views and loading times in aggregated form to improve the website. No cookies are set and no profiles are built across visits. The legal basis is our legitimate interest in improving the service (Art. 6(1)(f) GDPR).\n\n4. Loading event data (Render & Cloudflare):\nYour browser loads event data from our API (wasgehtwien.onrender.com), which is hosted by Render Services, Inc. (USA) and delivered via the network of Cloudflare, Inc. (USA); this processes your IP address and technical connection data. To protect against overload, we briefly count requests per IP address in memory (for at most one minute, never stored permanently). The legal basis is our legitimate interest in secure operation (Art. 6(1)(f) GDPR).\n\n5. Map service (Esri):\nMap tiles are loaded directly from servers of Esri Inc. (USA) (server.arcgisonline.com), which technically requires transmitting your IP address to Esri. The legal basis is our legitimate interest in displaying the map (Art. 6(1)(f) GDPR).\n\n6. Event images:\nPreview images of individual events are loaded directly from the servers of the respective source (e.g. Resident Advisor, Eventbrite), which transmits your IP address to these providers. The legal basis is our legitimate interest in a clear presentation (Art. 6(1)(f) GDPR).\n\n7. Location data (GPS / geolocation):\nLocation sharing only happens with your consent via your browser's prompt and is voluntary. Your coordinates stay in your browser, are only used to calculate distances and are never sent to us or stored. The legal basis is your consent (Art. 6(1)(a) GDPR), which you can withdraw at any time in your browser settings.\n\n8. Local storage in your browser:\nIf you switch on the dark theme, this setting is stored in your browser's local storage (localStorage, key \"wienwasgeht_theme\"). It never leaves your device. This is strictly necessary for the feature you requested (§ 165(3) Austrian Telecommunications Act 2021).\n\n9. Fonts & icons:\nFonts and icons are served from our own server. No connection is made to Google Fonts or other CDNs.\n\n10. External links:\nWhen you follow ticket, organiser or donation links (e.g. Buy Me a Coffee), you leave WienWasGeht; the privacy policies of those providers apply there.\n\n11. Transfers to the USA:\nVercel, Render, Cloudflare and Esri are based in the USA. Transfers are based on the European Commission's adequacy decision for the EU-US Data Privacy Framework where the provider is certified under it, and otherwise on the European Commission's standard contractual clauses (Art. 46(2)(c) GDPR).\n\n12. Your rights:\nYou have the right of access (Art. 15 GDPR), rectification (Art. 16), erasure (Art. 17), restriction of processing (Art. 18), data portability (Art. 20) and to object to processing based on legitimate interests (Art. 21). You can withdraw consent at any time with effect for the future (Art. 7(3)). Please contact simplyycoding@gmail.com.\nYou also have the right to lodge a complaint with the Austrian Data Protection Authority: https://www.dsb.gv.at",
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
