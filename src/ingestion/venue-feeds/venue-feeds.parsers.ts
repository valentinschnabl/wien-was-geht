import { Prisma } from '@prisma/client';
import { createViennaDate } from '../../common/utils/time.util';
import { detectIsFree } from '../../common/utils/pricing.util';

export const VENUE_FEEDS_PROVIDER = 'VENUE_FEEDS';

/** A venue that publishes its programme in a machine-readable format. */
export interface VenueFeedConfig {
  /** Short stable key used in externalIds, e.g. "reigen". */
  key: string;
  venueName: string;
  /** Fixed venue coordinates (OpenStreetMap). */
  lat: number;
  lng: number;
  /** A specific category, or 'General' to let the AI/keyword categorizer decide. */
  category: string;
  /** Fallback link when an event has no own URL. */
  pageUrl: string;
}

export interface TimeWindow {
  start: Date;
  end: Date;
}

/** Today 00:00 to tomorrow 23:59:59 in Vienna time (the site's 48h window). */
export function viennaTwoDayWindow(now: Date = new Date()): TimeWindow {
  const viennaDay = (offsetDays: number) =>
    new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Vienna' }).format(
      new Date(now.getTime() + offsetDays * 24 * 60 * 60 * 1000),
    );
  return {
    start: createViennaDate(viennaDay(0), '00:00:00'),
    end: createViennaDate(viennaDay(1), '23:59:59'),
  };
}

/** True when the event overlaps the window (starts before it ends, ends after it starts). */
export function overlapsWindow(
  start: Date,
  end: Date | null,
  window: TimeWindow,
): boolean {
  if (isNaN(start.getTime())) return false;
  return start <= window.end && (end ?? start) >= window.start;
}

/** Parses a timestamp; values without a UTC offset are treated as Vienna local time. */
export function parseLocalOrOffsetDate(value: string): Date {
  const v = value.trim();
  if (/(Z|[+-]\d{2}:?\d{2})$/.test(v)) {
    return new Date(v);
  }
  const [datePart, timePart = '00:00:00'] = v.split(/[T ]/);
  return createViennaDate(datePart, timePart);
}

export function stripHtml(
  html: string | null | undefined,
  maxLength = 500,
): string | null {
  if (!html) return null;
  const text = html
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&#x27;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#8211;|&ndash;/g, '–')
    .replace(/&#8217;|&rsquo;/g, '’')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return null;
  return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}

function buildEvent(
  venue: VenueFeedConfig,
  fields: {
    id: string;
    title: string;
    description: string | null;
    url: string | null;
    start: Date;
    end: Date | null;
    isFree?: boolean | null;
  },
): Prisma.EventCreateInput {
  const venueName = venue.venueName;
  const isFree =
    fields.isFree ??
    detectIsFree(
      VENUE_FEEDS_PROVIDER,
      fields.title,
      fields.description,
      null,
      venueName,
    );
  return {
    externalId: `venuefeed-${venue.key}-${fields.id}`,
    provider: VENUE_FEEDS_PROVIDER,
    title: fields.title,
    description: fields.description,
    category: venue.category,
    url: fields.url || venue.pageUrl,
    imageUrl: null, // No third-party images stored
    startTime: fields.start,
    endTime: fields.end ?? new Date(fields.start.getTime() + 3 * 3600000),
    venueName,
    latitude: venue.lat ?? 0,
    longitude: venue.lng ?? 0,
    // undefined lets the categorizer resolve pricing when nothing is known
    isFree: isFree === null ? undefined : isFree,
  };
}

// ---------------------------------------------------------------------------
// 1. WordPress "The Events Calendar" REST API (/wp-json/tribe/events/v1/events)
// ---------------------------------------------------------------------------

interface TribeEvent {
  id: number;
  title?: string;
  description?: string;
  url?: string;
  utc_start_date?: string;
  utc_end_date?: string;
  cost?: string;
  cost_details?: { values?: string[] };
}

export function parseTribeEvents(
  data: { events?: TribeEvent[] } | null | undefined,
  venue: VenueFeedConfig,
  window: TimeWindow,
): Prisma.EventCreateInput[] {
  const events: Prisma.EventCreateInput[] = [];
  for (const ev of data?.events ?? []) {
    if (!ev?.id || !ev.title || !ev.utc_start_date) continue;
    // utc_* fields are UTC without an offset marker
    const start = new Date(`${ev.utc_start_date.replace(' ', 'T')}Z`);
    const end = ev.utc_end_date
      ? new Date(`${ev.utc_end_date.replace(' ', 'T')}Z`)
      : null;
    if (!overlapsWindow(start, end, window)) continue;

    const title = stripHtml(ev.title, 200) ?? ev.title;
    const description = stripHtml(ev.description);
    const prices = (ev.cost_details?.values ?? [])
      .map(Number)
      .filter((n) => !isNaN(n));
    const costText = ev.cost ?? '';
    let isFree: boolean | null = null;
    if (prices.some((p) => p > 0)) isFree = false;
    else if (prices.length > 0 && prices.every((p) => p === 0)) isFree = true;
    else
      isFree = detectIsFree(
        VENUE_FEEDS_PROVIDER,
        title,
        `${costText} ${description ?? ''}`,
        null,
        venue.venueName,
      );

    events.push(
      buildEvent(venue, {
        id: String(ev.id),
        title,
        description,
        url: ev.url ?? null,
        start,
        end,
        isFree,
      }),
    );
  }
  return events;
}

// ---------------------------------------------------------------------------
// 2. schema.org Event JSON-LD embedded in a programme page
// ---------------------------------------------------------------------------

type JsonLdNode = Record<string, unknown>;

export function extractJsonLdEvents(html: string): JsonLdNode[] {
  const found: JsonLdNode[] = [];
  const blocks =
    html.match(/<script[^>]*application\/ld\+json[^>]*>[\s\S]*?<\/script>/gi) ??
    [];
  for (const block of blocks) {
    const json = block
      .replace(/^<script[^>]*>/i, '')
      .replace(/<\/script>$/i, '');
    let parsed: unknown;
    try {
      parsed = JSON.parse(json.trim());
    } catch {
      continue;
    }
    // Breadth-first queue keeps document order, so the first listing of a duplicate wins
    const queue: unknown[] = [parsed];
    while (queue.length > 0) {
      const node = queue.shift();
      if (Array.isArray(node)) {
        queue.push(...node);
      } else if (node && typeof node === 'object') {
        const obj = node as JsonLdNode;
        const type = obj['@type'];
        const types = Array.isArray(type) ? type : [type];
        if (types.some((t) => typeof t === 'string' && t.endsWith('Event'))) {
          found.push(obj);
        }
        for (const key of ['@graph', 'itemListElement', 'item', 'subEvent']) {
          if (key in obj) queue.push(obj[key]);
        }
      }
    }
  }
  return found;
}

export function parseJsonLdEvents(
  html: string,
  venue: VenueFeedConfig,
  window: TimeWindow,
): Prisma.EventCreateInput[] {
  const events: Prisma.EventCreateInput[] = [];
  const seen = new Set<string>();
  for (const node of extractJsonLdEvents(html)) {
    const name = typeof node.name === 'string' ? node.name : null;
    const startRaw = typeof node.startDate === 'string' ? node.startDate : null;
    if (!name || !startRaw) continue;

    const start = parseLocalOrOffsetDate(startRaw);
    const end =
      typeof node.endDate === 'string'
        ? parseLocalOrOffsetDate(node.endDate)
        : null;
    if (!overlapsWindow(start, end, window)) continue;

    const id = `${slugify(name)}-${start.toISOString()}`;
    if (seen.has(id)) continue;
    seen.add(id);

    const offers = (
      Array.isArray(node.offers) ? node.offers[0] : node.offers
    ) as JsonLdNode | undefined;
    const url =
      (typeof node.url === 'string' && node.url) ||
      (offers && typeof offers.url === 'string' && offers.url) ||
      null;
    const price =
      offers && offers.price !== undefined ? Number(offers.price) : NaN;
    const title = stripHtml(name, 200) ?? name;
    const description = stripHtml(
      typeof node.description === 'string' ? node.description : null,
    );

    events.push(
      buildEvent(venue, {
        id,
        title,
        description,
        url,
        start,
        end,
        isFree: !isNaN(price) ? price === 0 : null,
      }),
    );
  }
  return events;
}

// ---------------------------------------------------------------------------
// 3. iCalendar (.ics)
// ---------------------------------------------------------------------------

export interface IcsEvent {
  uid?: string;
  summary?: string;
  description?: string;
  location?: string;
  url?: string;
  start?: Date;
  end?: Date;
}

function unescapeIcs(value: string): string {
  return value.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1');
}

/** Parses DTSTART/DTEND values: UTC (…Z), floating/TZID local time (Vienna), or all-day dates. */
function parseIcsDate(value: string): Date | undefined {
  const m = value.match(
    /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/,
  );
  if (!m) return undefined;
  const [, y, mo, d, h = '00', mi = '00', s = '00', z] = m;
  if (z) return new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +s));
  return createViennaDate(`${y}-${mo}-${d}`, `${h}:${mi}:${s}`);
}

export function parseIcs(text: string): IcsEvent[] {
  // Unfold continuation lines (RFC 5545: a line starting with a space or tab continues the previous one)
  const lines = text
    .replace(/\r\n/g, '\n')
    .replace(/\n[ \t]/g, '')
    .split('\n');
  const events: IcsEvent[] = [];
  let current: IcsEvent | null = null;
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') {
      current = {};
      continue;
    }
    if (line === 'END:VEVENT') {
      if (current) events.push(current);
      current = null;
      continue;
    }
    if (!current) continue;
    const colon = line.indexOf(':');
    if (colon < 0) continue;
    const name = line.slice(0, colon).split(';')[0].toUpperCase();
    const value = line.slice(colon + 1);
    switch (name) {
      case 'UID':
        current.uid = value.trim();
        break;
      case 'SUMMARY':
        current.summary = unescapeIcs(value).trim();
        break;
      case 'DESCRIPTION':
        current.description = unescapeIcs(value);
        break;
      case 'LOCATION':
        current.location = unescapeIcs(value).trim();
        break;
      case 'URL':
        current.url = value.trim();
        break;
      case 'DTSTART':
        current.start = parseIcsDate(value.trim());
        break;
      case 'DTEND':
        current.end = parseIcsDate(value.trim());
        break;
    }
  }
  return events;
}

export function parseIcsEvents(
  text: string,
  venue: VenueFeedConfig,
  window: TimeWindow,
): Prisma.EventCreateInput[] {
  const events: Prisma.EventCreateInput[] = [];
  for (const ev of parseIcs(text)) {
    if (!ev.summary || !ev.start) continue;
    const end = ev.end ?? null;
    if (!overlapsWindow(ev.start, end, window)) continue;
    const id = ev.uid
      ? slugify(ev.uid)
      : `${slugify(ev.summary)}-${ev.start.toISOString()}`;
    events.push(
      buildEvent(venue, {
        id,
        title: stripHtml(ev.summary, 200) ?? ev.summary,
        description: stripHtml(ev.description),
        url: ev.url ?? null,
        start: ev.start,
        end,
      }),
    );
  }
  return events;
}
