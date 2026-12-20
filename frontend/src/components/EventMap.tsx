"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState, useMemo, useRef } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";
import { translations, Language, normalizeCategory, getCategoryLabel, getCategoryIcon } from "@/lib/i18n";
import LanguageSwitcher from "./LanguageSwitcher";
import ThemeToggle from "./ThemeToggle";
import type { EventRecord, UserLocation } from "./MapView";
import { calculateDistanceKm } from "@/lib/distance";
import { buildOverloadedUrl, localizePath, parseUrlFilters } from "@/lib/routing";
import { getVenueSlug, toEventRecord } from "@/lib/events";
import { getPageCopy } from "@/lib/page-copy";
import {
  formatEventDateRange,
  formatViennaTime,
  isViennaAllDay,
  viennaDayEnd,
  viennaDayStart,
} from "@/lib/vienna-time";

type QuickFilter = "all" | "live" | "tomorrow";

// Category filter chips, in display order
const CATEGORY_CHIPS = [
  { key: "Culture", icon: "fa-masks-theater", label: "filterCulture" },
  { key: "Nightlife", icon: "fa-moon", label: "filterNightlife" },
  { key: "Music", icon: "fa-music", label: "filterMusic" },
  { key: "Family", icon: "fa-children", label: "filterFamily" },
  { key: "Sports", icon: "fa-futbol", label: "filterSports" },
  { key: "Culinary", icon: "fa-utensils", label: "filterCulinary" },
] as const;

/** True for a plain left click; modified clicks (new tab, new window) keep native link behaviour. */
function isPlainLeftClick(e: ReactMouseEvent): boolean {
  return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
}

const MapView = dynamic(() => import("./MapView"), {
  ssr: false,
  loading: () => <div className="map-loading">Lade Karte...</div>,
});

export interface EventMapProps {
  initialEvents?: EventRecord[];
  initialCategory?: string;
  initialOnlyFree?: boolean;
  initialQuickFilter?: "all" | "live" | "tomorrow";
  initialSearchQuery?: string;
  /** Server render time (ISO). The first browser render uses it so the HTML matches exactly. */
  renderedAt?: string;
  /**
   * True when the server only sent this page's own events (category, venue,
   * tomorrow). Keeps each page's HTML small and distinct for search engines; the
   * full list loads in the browser as soon as a visitor filters beyond the page.
   */
  partialEvents?: boolean;
  /** Page language: German pages live at "/", English ones under "/en" */
  initialLanguage?: Language;
  /** Evergreen venue details shown on venue pages (address, short description, website) */
  venueInfo?: {
    name: string;
    address: string;
    postalCode: string;
    district: string;
    about: string;
    website?: string;
  };
}

export default function EventMap({
  initialEvents = [],
  initialCategory,
  initialOnlyFree,
  initialQuickFilter,
  initialSearchQuery,
  renderedAt,
  partialEvents = false,
  venueInfo,
  initialLanguage = "de",
}: EventMapProps) {
  // The language comes from the URL (/en/… = English), so server and browser agree
  const [language] = useState<Language>(initialLanguage);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [events, setEvents] = useState<EventRecord[]>(initialEvents);
  const [loading, setLoading] = useState(initialEvents.length === 0 && !partialEvents);
  const [hasFullData, setHasFullData] = useState(!partialEvents);
  const [error, setError] = useState<string | null>(null);

  // Events come pre-rendered from the server (cached, refreshed every 5 minutes).
  // The browser only calls the API when the server had none, when a hub page
  // needs the full list for a filter change, or when a tab comes back into view
  // after a long pause. This avoids downloading every event twice per visit.
  const lastLoadedAtRef = useRef<number>(0);
  const fullLoadStartedRef = useRef(false);

  const loadAllEvents = async (showSpinner: boolean, reportErrors = showSpinner) => {
    const rawApiBase = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";
    const apiBase = rawApiBase.replace(/\/+$/, "");
    try {
      if (showSpinner) {
        setLoading(true);
      }
      const response = await fetch(`${apiBase}/api/v1/events?limit=1000`);
      if (!response.ok) {
        throw new Error(`API returned status ${response.status}`);
      }

      const payload = await response.json();
      setEvents(((payload.data ?? []) as Record<string, unknown>[]).map(toEventRecord));
      setHasFullData(true);
      setError(null);
      lastLoadedAtRef.current = Date.now();
    } catch (err) {
      fullLoadStartedRef.current = false;
      if (reportErrors) {
        setError(err instanceof Error ? err.message : "Unknown error");
      }
    } finally {
      setLoading(false);
    }
  };

  /** Hub pages start with their own events only; fetch the rest when filters go beyond them. */
  const ensureFullData = () => {
    if (hasFullData || fullLoadStartedRef.current) return;
    fullLoadStartedRef.current = true;
    void loadAllEvents(false);
  };


  // Switching language opens the same page in the other language (/… ↔ /en/…),
  // keeping active filters and an opened event.
  const handleLanguageChange = (newLang: Language) => {
    if (newLang === language || typeof window === "undefined") return;
    const url = new URL(window.location.href);
    url.searchParams.delete("lang");
    const query = url.searchParams.toString();
    window.location.assign(`${localizePath(url.pathname, newLang)}${query ? `?${query}` : ""}`);
  };

  // Initialize theme from localStorage or default strictly to Light (White) mode on start
  useEffect(() => {
    const savedTheme = localStorage.getItem("wienwasgeht_theme");
    if (savedTheme === "dark" || savedTheme === "light") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTheme(savedTheme);
      document.documentElement.setAttribute("data-theme", savedTheme);
    } else {
      document.documentElement.setAttribute("data-theme", "light");
    }
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    document.documentElement.setAttribute("data-theme", nextTheme);
    localStorage.setItem("wienwasgeht_theme", nextTheme);
  };

  // Filter state
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery ?? "");
  const [selectedCategory, setSelectedCategory] = useState<string>(
    initialCategory ?? "all"
  );
  const [onlyFree, setOnlyFree] = useState(initialOnlyFree ?? false);
  const [includeConcluded, setIncludeConcluded] = useState(false);
  const [hideMultiDay, setHideMultiDay] = useState(false);
  const [quickFilter, setQuickFilter] = useState<"all" | "live" | "tomorrow">(
    initialQuickFilter ?? "all"
  );

  // Mobile Tab state (Map vs List View for Mobile UX)
  const [mobileTab, setMobileTab] = useState<"map" | "list">("map");

  // Hover, Selection & Popup state
  const [hoveredEventId, setHoveredEventId] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventRecord | null>(null);
  const [isMapPopupOpen, setIsMapPopupOpen] = useState(false);
  const [failedImageIds, setFailedImageIds] = useState<Record<string, boolean>>({});

  // Modal overlay state (Impressum / Datenschutz)
  const [activeModal, setActiveModal] = useState<"imprint" | "privacy" | null>(null);

  // Ref map for sidebar card elements
  const cardRefs = useRef<Record<string, HTMLElement | null>>({});

  // Geolocation state
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [locationState, setLocationState] = useState<
    "idle" | "locating" | "active" | "denied"
  >("idle");

  const t = translations[language];

  const requestBrowserLocation = () => {
    if (!navigator.geolocation) {
      setLocationState("denied");
      return;
    }

    setLocationState("locating");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setUserLocation({ lat: latitude, lng: longitude });
        setLocationState("active");
      },
      () => {
        setLocationState("denied");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Request location directly using browser standard API on page load
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    requestBrowserLocation();
  }, []);

  // Track whether event was opened from Map or List to route back appropriately
  const [selectionSource, setSelectionSource] = useState<"map" | "list">("map");

  // Smooth scroll sidebar to hovered event card
  useEffect(() => {
    if (hoveredEventId && cardRefs.current[hoveredEventId]) {
      cardRefs.current[hoveredEventId]?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, [hoveredEventId]);

  const [copiedToast, setCopiedToast] = useState(false);

  // Deep-linking: auto-select event from URL query parameter (?event=<id>)
  useEffect(() => {
    if (events.length === 0) return;
    if (typeof window === "undefined") return;

    const params = new URLSearchParams(window.location.search);
    const eventId = params.get("event");
    if (eventId) {
      const matched = events.find((e) => e.id === eventId);
      if (matched) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setSelectionSource("map");
        setSelectedEvent(matched);
        setHoveredEventId(matched.id);
        setMobileTab("list");
      }
    }
  }, [events]);

  // Synchronize initial filters from URL query parameters on direct load (e.g. for direct links with query params)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const parsed = parseUrlFilters(window.location.pathname, window.location.search);
    if (parsed.quickFilter !== "all") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setQuickFilter(parsed.quickFilter);
    }
    if (parsed.onlyFree) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setOnlyFree(true);
    }
    if (parsed.category !== "all") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelectedCategory(parsed.category);
    }
  }, []);

  const updateBrowserUrl = (
    newCategory: string,
    newOnlyFree: boolean,
    newQuickFilter: "all" | "live" | "tomorrow"
  ) => {
    if (typeof window === "undefined") return;

    const currentUrl = new URL(window.location.href);
    const nextUrl = buildOverloadedUrl({
      currentPath: currentUrl.pathname,
      category: newCategory,
      onlyFree: newOnlyFree,
      quickFilter: newQuickFilter,
      lang: language,
    });

    const currentUrlRelative = currentUrl.pathname + (currentUrl.search ? currentUrl.search : "");
    if (nextUrl !== currentUrlRelative) {
      window.history.pushState({}, "", nextUrl);
    }
  };

  // Current pathname (known during SSR too), so filter links render with real hrefs crawlers can follow
  const pathname = usePathname() ?? "/";

  const filterHref = (
    nextCategory: string,
    nextOnlyFree: boolean,
    nextQuickFilter: QuickFilter
  ) =>
    buildOverloadedUrl({
      currentPath: pathname,
      category: nextCategory,
      onlyFree: nextOnlyFree,
      quickFilter: nextQuickFilter,
      lang: language,
    });

  // Filter links keep instant client-side filtering on a plain click,
  // while ctrl/cmd/middle click still opens the topic page in a new tab.
  const handleFilterLinkClick = (
    e: ReactMouseEvent,
    nextCategory: string,
    nextOnlyFree: boolean,
    nextQuickFilter: QuickFilter
  ) => {
    if (!isPlainLeftClick(e)) return;
    e.preventDefault();
    ensureFullData();
    setSelectedCategory(nextCategory);
    setOnlyFree(nextOnlyFree);
    setQuickFilter(nextQuickFilter);
    setSelectedEvent(null);
    updateBrowserUrl(nextCategory, nextOnlyFree, nextQuickFilter);
  };

  // Links carrying filter parameters (?free=, ?when=, ?category=) are duplicates of
  // the clean topic pages; nofollow keeps search engines on the canonical URLs.
  const filterRel = (href: string) => (href.includes("?") ? "nofollow" : undefined);

  // Counts on hub pages would only cover the page's own events, so show them once
  // the full list is loaded (e.g. "Musik (0)" on a venue page would be misleading)
  const chipCount = (n: number) => (hasFullData ? ` (${n})` : "");

  const nextTomorrowFilter: QuickFilter = quickFilter === "tomorrow" ? "all" : "tomorrow";

  const pageCopy = getPageCopy({
    pathname,
    category: selectedCategory,
    onlyFree,
    quickFilter,
    language,
  });

  const venueHref = (venueName: string | null | undefined) => {
    const slug = getVenueSlug(venueName);
    if (!slug) return undefined;
    return localizePath(`/venue/${slug}`, language);
  };

  // Handle browser Back/Forward navigation (popstate)
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handlePopState = () => {
      const parsed = parseUrlFilters(window.location.pathname, window.location.search);
      ensureFullData();

      // 1. Language sync

      // 2. Event selection sync
      if (parsed.eventId) {
        const matched = events.find((e) => e.id === parsed.eventId);
        if (matched) {
          setSelectedEvent(matched);
          setHoveredEventId(matched.id);
        } else {
          setSelectedEvent(null);
          setHoveredEventId(null);
        }
      } else {
        setSelectedEvent(null);
        setHoveredEventId(null);
      }

      // 3. Filters sync
      setSelectedCategory(parsed.category);
      setOnlyFree(parsed.onlyFree);
      setQuickFilter(parsed.quickFilter);
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [events]);

  const handleHoverEvent = (id: string | null) => {
    setHoveredEventId(id);
  };

  const handleSelectEvent = (event: EventRecord, source: "map" | "list" = "map") => {
    // Dismiss mobile keyboard if searching
    if (typeof document !== "undefined" && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setSelectionSource(source);
    setSelectedEvent(event);
    setHoveredEventId(event.id); // Automatically mark the event with the RED highlighted pin
    setMobileTab("list"); // On mobile, automatically switch to detailed view panel

    // Synchronize URL with ?event=<id>
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("event", event.id);
      window.history.pushState({ eventId: event.id }, "", url.toString());
    }
  };

  const handleBackFromDetail = () => {
    setSelectedEvent(null);
    setHoveredEventId(null);
    if (selectionSource === "map") {
      setMobileTab("map");
    } else {
      setMobileTab("list");
    }

    // Clear ?event parameter from URL
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.delete("event");
      const cleanUrl = url.pathname + (url.search ? url.search : "");
      window.history.pushState({}, "", cleanUrl);
    }
  };

  const handleShareEvent = async (event: EventRecord) => {
    if (typeof window === "undefined") return;
    const shareUrl = `${window.location.origin}${window.location.pathname}?event=${encodeURIComponent(event.id)}`;
    const shareData = {
      title: `${event.title} – WienWasGeht`,
      text: `${event.title} in Wien (${event.venueName || "Wien"})`,
      url: shareUrl,
    };

    if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 2500);
    } catch {
      window.prompt(language === "de" ? "Link kopieren:" : "Copy link:", shareUrl);
    }
  };

  const handleImageError = (id: string) => {
    setFailedImageIds((prev) => ({ ...prev, [id]: true }));
  };

  useEffect(() => {
    const REFRESH_AFTER_MS = 10 * 60 * 1000;

    if (initialEvents.length === 0 && !partialEvents) {
      // The spinner is already on (initial state); just load and report errors.
      // All state updates in loadAllEvents happen after an await, not synchronously.
      fullLoadStartedRef.current = true;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      void loadAllEvents(false, true);
    } else {
      lastLoadedAtRef.current = Date.now();
    }

    const handleVisibility = () => {
      if (
        document.visibilityState === "visible" &&
        Date.now() - lastLoadedAtRef.current > REFRESH_AFTER_MS
      ) {
        // Refresh with the full list only if the page already uses it
        if (fullLoadStartedRef.current || !partialEvents) {
          void loadAllEvents(false);
        }
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // "Now" for live/today/tomorrow logic. The first render uses the server's render
  // time so the browser output matches the (possibly cached) server HTML; after
  // mounting it switches to the real clock and ticks every minute.
  const [nowMs, setNowMs] = useState<number>(() => (renderedAt ? Date.parse(renderedAt) : 0));
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNowMs(Date.now());
    const timer = setInterval(() => setNowMs(Date.now()), 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  // Filter events: SCOPED TO TODAY OR TOMORROW
  const filteredEvents = useMemo(() => {
    const now = new Date(nowMs);
    const todayStart = viennaDayStart(now);
    const todayEnd = viennaDayEnd(now);
    const tomorrowStart = viennaDayStart(now, 1);
    const tomorrowEnd = viennaDayEnd(now, 1);

    // Reference location: User coordinates or fallback to Vienna City Center (48.2082, 16.3738)
    const referenceLocation = userLocation ?? { lat: 48.2082, lng: 16.3738 };

    return events
      .map((ev) => {
        let dist: number | null = null;
        if (
          typeof ev.latitude === "number" &&
          typeof ev.longitude === "number" &&
          ev.latitude !== 0 &&
          ev.longitude !== 0
        ) {
          dist = calculateDistanceKm(
            referenceLocation.lat,
            referenceLocation.lng,
            ev.latitude,
            ev.longitude
          );
        }

        const start = ev.startTime ? new Date(ev.startTime) : now;
        const isAllDay = isViennaAllDay(start, ev.endTime ? new Date(ev.endTime) : null);

        const end = ev.endTime
          ? new Date(ev.endTime)
          : isAllDay
          ? viennaDayEnd(start)
          : new Date(start.getTime() + 3 * 60 * 60 * 1000);

        const isEventToday = start <= todayEnd && end >= todayStart;
        const isEventTomorrow = start <= tomorrowEnd && end >= tomorrowStart;

        // Classify temporal status
        let temporalStatus: "live" | "upcoming" | "tomorrow" | "concluded" = "upcoming";
        if (quickFilter === "tomorrow" || (!isEventToday && isEventTomorrow)) {
          temporalStatus = "tomorrow";
        } else if (end < now) {
          temporalStatus = "concluded";
        } else if (start <= now && end >= now) {
          temporalStatus = "live";
        } else {
          temporalStatus = "upcoming";
        }
        
        const isMultiDay =
          ev.startTime &&
          ev.endTime &&
          new Date(ev.endTime).getTime() - new Date(ev.startTime).getTime() > 36 * 60 * 60 * 1000;

        return { ...ev, distanceKm: dist, temporalStatus, startDate: start, endDate: end, isEventToday, isEventTomorrow, isMultiDay };
      })
      .filter((ev) => {
        // Hide Multi-Day / Long-running Exhibitions Filter
        if (hideMultiDay && ev.isMultiDay) {
          return false;
        }

        // Date / Quick Filter Chip Filtering
        if (quickFilter === "tomorrow") {
          if (!ev.isEventTomorrow) return false;
        } else if (quickFilter === "live") {
          if (!ev.isEventToday || ev.temporalStatus !== "live") return false;
        } else {
          // Default view: Today's events
          if (!ev.isEventToday) return false;

          // FR-303 Toggle: Exclude concluded events today if toggle is false
          if (!includeConcluded && ev.temporalStatus === "concluded") {
            return false;
          }
        }

        // Free / Admission Filter
        if (onlyFree && ev.isFree !== true) {
          return false;
        }

        // Category Filter
        if (selectedCategory !== "all") {
          const normEvCat = normalizeCategory(ev.category);
          const normSelected = normalizeCategory(selectedCategory);
          if (normEvCat !== normSelected) {
            return false;
          }
        }

        // Search Query Filter
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const titleMatch = ev.title.toLowerCase().includes(q);
          const venueMatch = ev.venueName?.toLowerCase().includes(q) ?? false;
          if (!titleMatch && !venueMatch) return false;
        }

        return true;
      })
      .sort((a, b) => {
        // Sort strictly by distance ascending across all filter views
        const distA = a.distanceKm ?? 9999;
        const distB = b.distanceKm ?? 9999;
        if (distA !== distB) {
          return distA - distB;
        }
        return a.title.localeCompare(b.title);
      });
  }, [events, userLocation, includeConcluded, hideMultiDay, searchQuery, quickFilter, selectedCategory, onlyFree, nowMs]);

  // Compute category event counts for badges
  const stats = useMemo(() => {
    let todayTotal = 0;
    let tomorrowTotal = 0;
    let liveTotal = 0;
    let freeTotal = 0;

    const categoryCounts: Record<string, number> = {
      all: 0,
      Culture: 0,
      Nightlife: 0,
      Music: 0,
      Family: 0,
      Sports: 0,
      Culinary: 0,
    };

    const now = new Date(nowMs);
    const todayStart = viennaDayStart(now);
    const todayEnd = viennaDayEnd(now);
    const tomorrowStart = viennaDayStart(now, 1);
    const tomorrowEnd = viennaDayEnd(now, 1);

    events.forEach((ev) => {
      const isMultiDay =
        ev.startTime &&
        ev.endTime &&
        new Date(ev.endTime).getTime() - new Date(ev.startTime).getTime() > 36 * 60 * 60 * 1000;

      if (hideMultiDay && isMultiDay) {
        return;
      }

      const start = ev.startTime ? new Date(ev.startTime) : now;
      const end = ev.endTime ? new Date(ev.endTime) : new Date(start.getTime() + 3 * 3600000);

      const isToday = start <= todayEnd && end >= todayStart;
      const isTomorrow = start <= tomorrowEnd && end >= tomorrowStart;
      const isLive = start <= now && end >= now;
      const isConcluded = end < now;

      if (isToday) {
        if (includeConcluded || !isConcluded) {
          todayTotal++;
        }
        if (isLive) {
          liveTotal++;
        }
      }
      if (isTomorrow) {
        tomorrowTotal++;
      }

      // Count categories and free events scoped strictly to active visible filter
      let inScope = false;
      if (quickFilter === "tomorrow") {
        inScope = isTomorrow;
      } else if (quickFilter === "live") {
        inScope = isToday && isLive;
      } else {
        inScope = isToday && (includeConcluded || !isConcluded);
      }

      if (inScope) {
        categoryCounts.all++;
        if (ev.isFree === true) {
          freeTotal++;
        }
        const norm = normalizeCategory(ev.category);
        if (categoryCounts[norm] !== undefined) {
          categoryCounts[norm]++;
        }
      }
    });

    return { todayTotal, tomorrowTotal, liveTotal, freeTotal, categoryCounts };
  }, [events, quickFilter, includeConcluded, hideMultiDay, nowMs]);

  return (
    <div className="app-container-clean">
      {/* Clean Rebranded Header */}
      <header className="app-header-clean">
        <div className="header-branding">
          <div className="city-badge-row">
            <a
              href={localizePath("/", language)}
              style={{ textDecoration: "none", color: "inherit" }}
              title={language === "de" ? "WienWasGeht — Startseite" : "WienWasGeht — Home"}
            >
              <span className="header-title">{t.appTitle}</span>
            </a>
            <span className="stats-pill">
              {quickFilter === "tomorrow" ? (
                <>
                  <i className="fa-solid fa-calendar-day"></i> {stats.tomorrowTotal} {t.statsTomorrow}
                </>
              ) : (
                <>
                  <i className="fa-solid fa-bolt"></i> {stats.liveTotal} {t.statsNow} &bull;{" "}
                  <i className="fa-solid fa-clock"></i> {Math.max(0, stats.todayTotal - stats.liveTotal)} {t.statsLater}
                </>
              )}
            </span>
          </div>
          {/* Page H1: follows the current page and filters (e.g. "Clubs & Partys heute in Wien") */}
          <h1 className="header-subtitle">{pageCopy.heading}</h1>
        </div>

        <div className="header-actions">
          <ThemeToggle
            theme={theme}
            onToggle={toggleTheme}
            language={language}
          />
          <LanguageSwitcher
            currentLanguage={language}
            onLanguageChange={handleLanguageChange}
          />
          <a
            href="https://buymeacoffee.com/wienwasgeht"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-beer-header"
            title={
              language === "de"
                ? "WienWasGeht unterstützen (Bier ausgeben) 🍺"
                : "Support WienWasGeht (Buy a beer) 🍺"
            }
            aria-label="Bier spendieren / Buy Me a Coffee"
          >
            <i className="fa-solid fa-beer-mug-empty"></i>
          </a>
        </div>
      </header>
      {/* Global Category & Live Filter Bar (Always accessible on both Map & List views on Mobile & Desktop) */}
      <div className="global-category-bar">
        <div className="category-chips-scroll">
          <a
            href={filterHref(selectedCategory, onlyFree, "all")}
            rel={filterRel(filterHref(selectedCategory, onlyFree, "all"))}
            className={`cat-chip ${quickFilter === "all" ? "active" : ""}`}
            onClick={(e) => handleFilterLinkClick(e, selectedCategory, onlyFree, "all")}
          >
            <i className="fa-solid fa-calendar-day"></i>
            <span>{t.filterToday}{chipCount(stats.todayTotal)}</span>
          </a>

          <button
            type="button"
            className={`cat-chip cat-chip-live ${quickFilter === "live" ? "active" : ""}`}
            onClick={() => {
              const next = quickFilter === "live" ? "all" : "live";
              ensureFullData();
              setQuickFilter(next);
              setSelectedEvent(null);
              updateBrowserUrl(selectedCategory, onlyFree, next);
            }}
          >
            <i className="fa-solid fa-bolt"></i>
            <span>{t.statusLive}{chipCount(stats.liveTotal)}</span>
          </button>

          <a
            href={filterHref(selectedCategory, onlyFree, nextTomorrowFilter)}
            rel={filterRel(filterHref(selectedCategory, onlyFree, nextTomorrowFilter))}
            className={`cat-chip cat-chip-tomorrow ${quickFilter === "tomorrow" ? "active" : ""}`}
            onClick={(e) => handleFilterLinkClick(e, selectedCategory, onlyFree, nextTomorrowFilter)}
          >
            <i className="fa-solid fa-calendar-plus"></i>
            <span>{t.statusTomorrow}{chipCount(stats.tomorrowTotal)}</span>
          </a>

          <a
            href={filterHref(selectedCategory, !onlyFree, quickFilter)}
            rel={filterRel(filterHref(selectedCategory, !onlyFree, quickFilter))}
            className={`cat-chip cat-chip-free ${onlyFree ? "active" : ""}`}
            onClick={(e) => handleFilterLinkClick(e, selectedCategory, !onlyFree, quickFilter)}
          >
            <i className="fa-solid fa-tag"></i>
            <span>{t.filterFree}{chipCount(stats.freeTotal)}</span>
          </a>

          {CATEGORY_CHIPS.map((chip) => {
            const isActive = selectedCategory === chip.key;
            const nextCategory = isActive ? "all" : chip.key;
            return (
              <a
                key={chip.key}
                href={filterHref(nextCategory, onlyFree, quickFilter)}
                rel={filterRel(filterHref(nextCategory, onlyFree, quickFilter))}
                className={`cat-chip ${isActive ? "active" : ""}`}
                onClick={(e) => handleFilterLinkClick(e, nextCategory, onlyFree, quickFilter)}
              >
                <i className={`fa-solid ${chip.icon}`}></i>
                <span>{t[chip.label]}{chipCount(stats.categoryCounts[chip.key])}</span>
              </a>
            );
          })}
        </div>
      </div>

      {/* Dashboard Layout - Responsive Grid & Mobile View Switching */}
      <div className={`dashboard-grid mobile-view-${mobileTab}`}>
        {/* Enlarged Map Panel */}
        <section className="clean-panel panel-map">
          <div className="panel-header map-panel-header">
            <div className="map-header-left">
              <i className="fa-solid fa-map-location-dot"></i> <span>Wien Karte</span>
            </div>

            <div className="header-toggle-group" style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
              {/* Hide Multi-Day Events Toggle */}
              <label className="checkbox-label header-toggle" title={t.toggleHideMultiDayHint}>
                <input
                  type="checkbox"
                  checked={hideMultiDay}
                  onChange={(e) => setHideMultiDay(e.target.checked)}
                  className="checkbox-input"
                />
                <span className="checkbox-custom"></span>
                <span className="label-text">{t.toggleHideMultiDay}</span>
              </label>

              {/* FR-303 Concluded Events Toggle */}
              <label className="checkbox-label header-toggle" title={t.toggleConcludedHint}>
                <input
                  type="checkbox"
                  checked={includeConcluded}
                  onChange={(e) => setIncludeConcluded(e.target.checked)}
                  className="checkbox-input"
                />
                <span className="checkbox-custom"></span>
                <span className="label-text">{t.toggleConcluded}</span>
              </label>
            </div>
          </div>

          {loading ? <div className="map-loading">{t.loadingEvents}</div> : null}
          {error ? <p className="error">{t.errorLoading}: {error}</p> : null}

          {!loading && !error && (
            <MapView
              events={filteredEvents}
              userLocation={userLocation}
              language={language}
              theme={theme}
              onLocateClick={requestBrowserLocation}
              locationState={locationState}
              onSelectEvent={(event) => handleSelectEvent(event, "map")}
              selectedEvent={selectedEvent}
              selectionSource={selectionSource}
              hoveredEventId={hoveredEventId}
              onHoverEvent={handleHoverEvent}
              onPopupStateChange={(isOpen) => setIsMapPopupOpen(isOpen)}
            />
          )}
        </section>

        {/* Sidebar Panel: Renders Event List AND Selected Event Detail View with display toggling to preserve exact scroll position */}
        <aside className="clean-panel panel-list">
          {selectedEvent && (
            /* DETAILED EVENT PAGE ON THE RIGHT SIDEBAR */
            <div className="sidebar-detail-view">
              {/* Top bar with Back and Share button */}
              <div className="sidebar-detail-top-bar">
                <button
                  type="button"
                  className="btn-back-sidebar"
                  onClick={handleBackFromDetail}
                >
                  <i className="fa-solid fa-arrow-left"></i>{" "}
                  {selectionSource === "map"
                    ? language === "de"
                      ? "Zurück zur Karte"
                      : "Back to map"
                    : language === "de"
                    ? "Zurück zur Liste"
                    : "Back to list"}
                </button>
                <button
                  type="button"
                  className="btn-share-top"
                  onClick={() => handleShareEvent(selectedEvent)}
                  title={t.shareEvent}
                  aria-label={t.shareEvent}
                >
                  <i className="fa-solid fa-arrow-up-from-bracket"></i>{" "}
                  <span>{t.shareEvent}</span>
                </button>
              </div>

              {/* Event Image Banner or Clean Informative Placeholder */}
              <div className="sidebar-detail-image-wrapper">
                {selectedEvent.imageUrl && !failedImageIds[selectedEvent.id] ? (
                  <img
                    src={selectedEvent.imageUrl}
                    alt={selectedEvent.title}
                    className="sidebar-detail-image"
                    onError={() => handleImageError(selectedEvent.id)}
                  />
                ) : (
                  <div className="sidebar-detail-placeholder">
                    <i className="fa-solid fa-image placeholder-icon"></i>
                    <span>
                      {language === "de"
                        ? "Kein Bild für dieses Event verfügbar"
                        : "No image available for this event"}
                    </span>
                  </div>
                )}
              </div>

              <div className="sidebar-detail-content">
                <div className="compact-top-tags">
                  {(() => {
                    // Category tag always links to its topic page (/category/<slug>).
                    // Filter in place when that is where in-page filtering would land anyway
                    // (home and category pages); on venue/weekend pages, navigate normally.
                    const tagCategory = normalizeCategory(selectedEvent.category);
                    const topicHref = buildOverloadedUrl({
                      category: tagCategory,
                      lang: language,
                    });
                    const filtersInPlace = filterHref(tagCategory, false, "all") === topicHref;
                    return (
                      <a
                        href={topicHref}
                        className={`badge badge-cat badge-cat-${tagCategory.toLowerCase()}`}
                        onClick={(e) => {
                          if (filtersInPlace) {
                            handleFilterLinkClick(e, tagCategory, false, "all");
                          }
                        }}
                      >
                        <i
                          className={`fa-solid ${getCategoryIcon(
                            selectedEvent.category
                          )}`}
                        ></i>{" "}
                        {getCategoryLabel(selectedEvent.category, language)}
                      </a>
                    );
                  })()}
                  {selectedEvent.temporalStatus === "live" && (
                    <span className="badge badge-live">
                      <i className="fa-solid fa-circle badge-dot"></i> {t.statusLive}
                    </span>
                  )}
                  {selectedEvent.temporalStatus === "tomorrow" && (
                    <span className="badge badge-upcoming">
                      <i className="fa-solid fa-calendar-day"></i> {t.statusTomorrow}
                    </span>
                  )}
                  {selectedEvent.temporalStatus === "upcoming" && (
                    <span className="badge badge-upcoming">
                      <i className="fa-solid fa-clock"></i> {t.statusUpcoming("")}
                    </span>
                  )}
                  {selectedEvent.temporalStatus === "concluded" && (
                    <span className="badge badge-concluded">
                      <i className="fa-solid fa-circle badge-dot"></i> {t.statusConcluded}
                    </span>
                  )}
                  {selectedEvent.isFree === true && (
                    <span className="badge badge-free">
                      <i className="fa-solid fa-tag badge-icon"></i> {t.badgeFree}
                    </span>
                  )}

                  {typeof selectedEvent.distanceKm === "number" && (
                    <span className="distance-pill">
                      <i className="fa-solid fa-location-arrow"></i>{" "}
                      {selectedEvent.distanceKm.toFixed(1)} km
                    </span>
                  )}
                </div>

                <h3 className="sidebar-detail-title">{selectedEvent.title}</h3>

                <div className="sidebar-detail-meta">
                  <div>
                    <i className="fa-solid fa-location-dot"></i>{" "}
                    {(() => {
                      const href = venueHref(selectedEvent.venueName);
                      const label = <strong>{selectedEvent.venueName || t.venueDefault}</strong>;
                      return href ? (
                        <a href={href} className="venue-link">
                          {label}
                        </a>
                      ) : (
                        label
                      );
                    })()}
                  </div>
                  <div>
                    <i className="fa-solid fa-calendar-days"></i>{" "}
                    {formatEventDateRange(
                      selectedEvent.startTime,
                      selectedEvent.endTime,
                      language
                    )}
                  </div>
                  <div>
                    <i className="fa-solid fa-tag"></i>{" "}
                    <span>{getCategoryLabel(selectedEvent.category, language)}</span>
                  </div>
                </div>

                <div className="sidebar-detail-description">
                  <h4>{language === "de" ? "Beschreibung" : "Description"}</h4>
                  <p>
                    {selectedEvent.description ||
                      (language === "de"
                        ? "Keine nähere Beschreibung verfügbar."
                        : "No detailed description available.")}
                  </p>
                </div>

                <div className="sidebar-detail-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-share-action"
                    onClick={() => handleShareEvent(selectedEvent)}
                  >
                    <i className="fa-solid fa-arrow-up-from-bracket"></i> {t.shareEvent}
                  </button>
                  {selectedEvent.url && (
                    <a
                      href={selectedEvent.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-primary btn-ticket-action"
                    >
                      {t.externalLink}{" "}
                      <i className="fa-solid fa-arrow-up-right-from-square"></i>
                    </a>
                  )}
                </div>

                {/* Community Support / Buy Me a Coffee Callout (Option A) */}
                <div className="detail-support-card">
                  <div className="detail-support-header">
                    <span className="detail-support-icon" aria-hidden="true">🍺</span>
                    <div className="detail-support-text">
                      <span className="detail-support-title">{t.supportCardTitle}</span>
                      <p className="detail-support-desc">{t.supportCardDesc}</p>
                    </div>
                  </div>
                  <a
                    href="https://buymeacoffee.com/wienwasgeht"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-support-card"
                  >
                    <i className="fa-solid fa-beer-mug-empty"></i>{" "}
                    <span>{t.supportCardButton}</span>
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* COMPACT EVENT LIST VIEW (kept mounted with display: none when detail is open to preserve scroll position) */}
          <div
            className="sidebar-list-container"
            style={{
              display: selectedEvent ? "none" : "flex",
              flexDirection: "column",
              height: "100%",
              minHeight: 0,
              flex: 1,
            }}
          >
            <div className="panel-header list-panel-header">
                <div className="list-title-row" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", flexWrap: "wrap", gap: "8px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <h2 className="list-title">
                      {quickFilter === "tomorrow" ? t.eventsTomorrowTitle : t.eventsTitle}
                    </h2>
                    <span className="stats-pill">
                      <i className="fa-solid fa-calendar-day"></i> {filteredEvents.length} Events
                    </span>
                  </div>

                  <label className="checkbox-label header-toggle" title={t.toggleHideMultiDayHint}>
                    <input
                      type="checkbox"
                      checked={hideMultiDay}
                      onChange={(e) => setHideMultiDay(e.target.checked)}
                      className="checkbox-input"
                    />
                    <span className="checkbox-custom"></span>
                    <span className="label-text">{t.toggleHideMultiDay}</span>
                  </label>
                </div>
              </div>

              {/* Short visible intro for the current page (replaces the old hidden crawler text) */}
              <p className="list-intro">{pageCopy.intro}</p>

              {venueInfo && (
                <section className="venue-info">
                  <h2 className="venue-info-title">
                    {language === "de" ? `Über ${venueInfo.name}` : `About ${venueInfo.name}`}
                  </h2>
                  <p className="venue-info-about">{venueInfo.about}</p>
                  <p className="venue-info-address">
                    <i className="fa-solid fa-location-dot"></i> {venueInfo.address}, {venueInfo.postalCode} Wien
                    ({venueInfo.district})
                  </p>
                  {venueInfo.website && (
                    <a
                      href={venueInfo.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="venue-info-link"
                    >
                      {language === "de" ? "Offizielle Website" : "Official website"}{" "}
                      <i className="fa-solid fa-arrow-up-right-from-square"></i>
                    </a>
                  )}
                </section>
              )}

              {/* Search bar strictly over events */}
              <div className="sidebar-search-container">
                <i className="fa-solid fa-magnifying-glass search-icon"></i>
                <input
                  type="text"
                  placeholder={t.searchPlaceholder}
                  value={searchQuery}
                  onChange={(e) => {
                    ensureFullData();
                    setSearchQuery(e.target.value);
                  }}
                  className="search-input sidebar-search-input"
                />
              </div>

              <div className="event-list">
                {filteredEvents.length === 0 && !loading && (
                  <div className="empty-state">
                    <p>{t.noEvents}</p>
                  </div>
                )}

                {filteredEvents.map((event) => {
                  const startTimeStr = event.startTime
                    ? formatViennaTime(new Date(event.startTime), language === "de" ? "de-AT" : "en-US")
                    : "";
                  const isHovered = event.id === hoveredEventId;

                  return (
                    <article
                      key={event.id}
                      ref={(el) => {
                        cardRefs.current[event.id] = el;
                      }}
                      className={`event-compact-card ${isHovered ? "hovered" : ""}`}
                      onMouseEnter={() => !isMapPopupOpen && setHoveredEventId(event.id)}
                      onMouseLeave={() => !isMapPopupOpen && setHoveredEventId(null)}
                      onClick={() => handleSelectEvent(event, "list")}
                    >
                      <div className="compact-card-body">
                        {/* Database Picture Thumbnail or Clean Vector Placeholder */}
                        <div className="compact-thumb-wrapper">
                          {event.imageUrl && !failedImageIds[event.id] ? (
                            <img
                              src={event.imageUrl}
                              alt={event.title}
                              className="compact-thumb"
                              onError={() => handleImageError(event.id)}
                            />
                          ) : (
                            <div className="compact-thumb-placeholder">
                              <i className="fa-solid fa-image"></i>
                            </div>
                          )}
                        </div>

                        <div className="compact-info">
                          <div className="compact-top-tags">
                            {event.temporalStatus === "live" && (
                              <span className="badge badge-live">
                                <i className="fa-solid fa-circle badge-dot"></i> {t.statusLive}
                              </span>
                            )}
                            {event.temporalStatus === "tomorrow" && (
                              <span className="badge badge-upcoming">
                                <i className="fa-solid fa-calendar-day"></i>{" "}
                                {t.statusTomorrowUpcoming(startTimeStr)}
                              </span>
                            )}
                            {event.temporalStatus === "upcoming" && (
                              <span className="badge badge-upcoming">
                                <i className="fa-solid fa-clock"></i>{" "}
                                {t.statusUpcoming(startTimeStr)}
                              </span>
                            )}
                            {event.temporalStatus === "concluded" && (
                              <span className="badge badge-concluded">
                                <i className="fa-solid fa-circle badge-dot"></i> {t.statusConcluded}
                              </span>
                            )}
                            {event.isFree === true && (
                              <span className="badge badge-free">
                                <i className="fa-solid fa-tag badge-icon"></i> {t.badgeFree}
                              </span>
                            )}

                            {typeof event.distanceKm === "number" && (
                              <span className="distance-pill">
                                <i className="fa-solid fa-location-arrow"></i>{" "}
                                {event.distanceKm.toFixed(1)} km
                              </span>
                            )}
                          </div>

                          <h3 className="compact-title">{event.title}</h3>
                          <p className="compact-venue">
                            <i className="fa-solid fa-location-dot"></i>{" "}
                            {(() => {
                              const href = venueHref(event.venueName);
                              const label = event.venueName || t.venueDefault;
                              return href ? (
                                <a
                                  href={href}
                                  className="venue-link"
                                  // Don't also open the event detail when following the venue link
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {label}
                                </a>
                              ) : (
                                label
                              );
                            })()}
                          </p>

                          <p className="compact-time-range">
                            <i className="fa-solid fa-calendar-days"></i>{" "}
                            {formatEventDateRange(event.startTime, event.endTime, language)}
                          </p>

                          <div className="compact-bottom-row">
                            <button
                              type="button"
                              className="btn-card-details"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelectEvent(event, "list");
                              }}
                            >
                              {t.showDetails} &rarr;
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
        </aside>
      </div>

      {/* Floating View Switcher Bar for Mobile (< 768px) — Only visible on Map/List overview */}
      {!selectedEvent && (
        <div className="mobile-floating-switcher">
          <button
            type="button"
            className={`mobile-switch-btn ${mobileTab === "map" ? "active" : ""}`}
            onClick={() => setMobileTab("map")}
          >
            <i className="fa-solid fa-map-location-dot"></i> Karte
          </button>
          <button
            type="button"
            className={`mobile-switch-btn ${mobileTab === "list" ? "active" : ""}`}
            onClick={() => setMobileTab("list")}
          >
            <i className="fa-solid fa-list"></i> Liste ({filteredEvents.length})
          </button>
        </div>
      )}

      {/* Sleek Minimalist Footer Bar */}
      <footer className="app-footer-clean">
        <div className="footer-left">
          <span>WienWasGeht &bull; &copy; 2026</span>
        </div>

        <div className="footer-right">
          <a
            href="https://buymeacoffee.com/wienwasgeht"
            target="_blank"
            rel="noopener noreferrer"
            className="footer-beer-link"
            title={
              language === "de"
                ? "WienWasGeht ein Bier ausgeben"
                : "Buy us a beer on Buy Me a Coffee"
            }
          >
            <i className="fa-solid fa-beer-mug-empty"></i>{" "}
            <span>{language === "de" ? "Bier ausgeben" : "Buy a beer"}</span>
          </a>
          <span className="footer-divider">&bull;</span>
          <button
            type="button"
            className="btn-footer-link"
            onClick={() => setActiveModal("imprint")}
          >
            {t.imprint}
          </button>
          <span className="footer-divider">&bull;</span>
          <button
            type="button"
            className="btn-footer-link"
            onClick={() => setActiveModal("privacy")}
          >
            {t.privacyPolicy}
          </button>
        </div>
      </footer>

      {/* Impressum & Datenschutz Modal Overlay */}
      {activeModal && (
        <div className="modal-backdrop" onClick={() => setActiveModal(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                {activeModal === "imprint" ? t.imprintTitle : t.privacyTitle}
              </h3>
              <button
                type="button"
                className="btn-close-modal"
                onClick={() => setActiveModal(null)}
                aria-label="Schließen / Close"
              >
                &times;
              </button>
            </div>
            <div className="modal-body">
              <p>
                {(activeModal === "imprint" ? t.imprintText : t.privacyText)
                  .split("\n")
                  .map((line, idx) => {
                    if (line.includes("https://valentin-schnabl.at")) {
                      return (
                        <span key={idx}>
                          Website:{" "}
                          <a
                            href="https://valentin-schnabl.at"
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            valentin-schnabl.at
                          </a>
                          {"\n"}
                        </span>
                      );
                    }
                    if (line.includes("simplyycoding@gmail.com")) {
                      const prefix = line.split("simplyycoding@gmail.com")[0];
                      return (
                        <span key={idx}>
                          {prefix}
                          <a href="mailto:simplyycoding@gmail.com">
                            simplyycoding@gmail.com
                          </a>
                          {"\n"}
                        </span>
                      );
                    }
                    return <span key={idx}>{line}{"\n"}</span>;
                  })}
              </p>
            </div>
            <div className="modal-footer modal-footer-flex">
              {activeModal === "imprint" && (
                <a
                  href="https://buymeacoffee.com/wienwasgeht"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-beer-modal"
                >
                  <i className="fa-solid fa-beer-mug-empty"></i>{" "}
                  {language === "de"
                    ? "Bier ausgeben (Projekt unterstützen) 🍺"
                    : "Buy a beer (Support project) 🍺"}
                </a>
              )}
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setActiveModal(null)}
              >
                {t.close}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Share Toast Notification */}
      {copiedToast && (
        <div className="share-toast" role="status" aria-live="polite">
          <i className="fa-solid fa-circle-check"></i> {t.shareSuccess}
        </div>
      )}
    </div>
  );
}
