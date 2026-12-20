import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { Prisma } from '@prisma/client';
import { IEventProvider } from '../../interfaces/event-provider.interface';
import {
  TimeWindow,
  VenueFeedConfig,
  parseIcsEvents,
  parseJsonLdEvents,
  parseTribeEvents,
  viennaTwoDayWindow,
} from './venue-feeds.parsers';
import { CRAWLER_USER_AGENT } from '../../common/constants/user-agent';

type FeedKind = 'tribe-api' | 'json-ld' | 'ics-from-page' | 'ics-links-on-page';

interface VenueFeed extends VenueFeedConfig {
  kind: FeedKind;
  /** API endpoint, programme page or feed URL depending on kind. */
  source: string;
  /** For ics-* kinds: matches the iCal link(s) on the source page. */
  icsLinkPattern?: RegExp;
}

/**
 * Venues that publish their programme in a machine-readable form:
 * official event APIs, schema.org JSON-LD and iCal exports.
 * All checked in Dec 2026: robots.txt allows access and there is no bot protection.
 */
export const VENUE_FEEDS: VenueFeed[] = [
  {
    key: 'reigen',
    venueName: 'Reigen',
    lat: 48.1884,
    lng: 16.3036,
    category: 'General', // live concerts and club nights
    pageUrl: 'https://www.reigen.at/',
    kind: 'tribe-api',
    source: 'https://www.reigen.at/wp-json/tribe/events/v1/events',
  },
  {
    key: 'loop',
    venueName: 'Loop',
    lat: 48.2117,
    lng: 16.3393,
    category: 'Music',
    pageUrl: 'https://loop.co.at/',
    kind: 'tribe-api',
    source: 'https://loop.co.at/wp-json/tribe/events/v1/events',
  },
  {
    key: 'mak',
    venueName: 'MAK – Museum für angewandte Kunst',
    lat: 48.2074,
    lng: 16.3815,
    category: 'Culture',
    pageUrl: 'https://www.mak.at/programm/kalender',
    kind: 'json-ld',
    source: 'https://www.mak.at/programm/kalender',
  },
  {
    key: 'niedermair',
    venueName: 'Kabarett Niedermair',
    lat: 48.2095,
    lng: 16.3545,
    category: 'Culture',
    pageUrl: 'https://www.niedermair.at/spielplan/',
    kind: 'json-ld',
    source: 'https://www.niedermair.at/spielplan/',
  },
  {
    key: 'filmmuseum',
    venueName: 'Österreichisches Filmmuseum',
    lat: 48.2047,
    lng: 16.3684,
    category: 'Culture',
    pageUrl: 'https://www.filmmuseum.at/kinoprogramm/spielplan',
    kind: 'ics-from-page',
    source: 'https://www.filmmuseum.at/kinoprogramm/spielplan',
    icsLinkPattern: /href="([^"]*ical\.jart[^"]*)"/i,
  },
  {
    key: 'sargfabrik',
    venueName: 'Sargfabrik',
    lat: 48.1949,
    lng: 16.3052,
    category: 'General',
    pageUrl: 'https://sargfabrik.at/veranstaltungen',
    kind: 'ics-links-on-page',
    source: 'https://sargfabrik.at/veranstaltungen',
    icsLinkPattern: /href="(\/ical\/[^"]+)"/gi,
  },
];

const MAX_ICS_FILES_PER_VENUE = 30;

@Injectable()
export class VenueFeedsService implements IEventProvider {
  private readonly logger = new Logger(VenueFeedsService.name);

  constructor(private readonly httpService: HttpService) {}

  async fetchEvents(): Promise<Prisma.EventCreateInput[]> {
    this.logger.log(
      `Fetching programmes from ${VENUE_FEEDS.length} venue feeds...`,
    );
    const window = viennaTwoDayWindow();

    const settled = await Promise.allSettled(
      VENUE_FEEDS.map((feed) => this.fetchFeed(feed, window)),
    );

    const results: Prisma.EventCreateInput[] = [];
    settled.forEach((res, i) => {
      const feed = VENUE_FEEDS[i];
      if (res.status === 'fulfilled') {
        this.logger.log(
          `${feed.venueName}: ${res.value.length} events in the next 48h.`,
        );
        results.push(...res.value);
      } else {
        const reason =
          res.reason instanceof Error ? res.reason.message : String(res.reason);
        this.logger.warn(`Venue feed failed for ${feed.venueName}: ${reason}`);
      }
    });

    this.logger.log(`Total events from venue feeds: ${results.length}.`);
    return results;
  }

  private async fetchFeed(
    feed: VenueFeed,
    window: TimeWindow,
  ): Promise<Prisma.EventCreateInput[]> {
    switch (feed.kind) {
      case 'tribe-api': {
        const day = (d: Date) =>
          new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Europe/Vienna',
          }).format(d);
        const data = await this.get<{ events?: [] }>(feed.source, {
          start_date: `${day(window.start)} 00:00:00`,
          end_date: `${day(window.end)} 23:59:59`,
          per_page: 50,
        });
        return parseTribeEvents(data, feed, window);
      }
      case 'json-ld':
        return parseJsonLdEvents(
          await this.get<string>(feed.source),
          feed,
          window,
        );
      case 'ics-from-page': {
        const page = await this.get<string>(feed.source);
        const match = feed.icsLinkPattern
          ? page.match(feed.icsLinkPattern)
          : null;
        if (!match)
          throw new Error('iCal export link not found on programme page');
        const ics = await this.get<string>(
          this.absolute(match[1], feed.source),
        );
        return parseIcsEvents(ics, feed, window);
      }
      case 'ics-links-on-page': {
        const page = await this.get<string>(feed.source);
        const links = Array.from(
          new Set(Array.from(page.matchAll(feed.icsLinkPattern), (m) => m[1])),
        );
        if (links.length === 0)
          throw new Error('no iCal links found on programme page');
        const events: Prisma.EventCreateInput[] = [];
        // Sequential with a short pause to stay polite to small venue servers
        for (const link of links.slice(0, MAX_ICS_FILES_PER_VENUE)) {
          try {
            const ics = await this.get<string>(
              this.absolute(link, feed.source),
            );
            events.push(...parseIcsEvents(ics, feed, window));
          } catch (err) {
            this.logger.debug(
              `${feed.venueName}: skipped ${link}: ${(err as Error).message}`,
            );
          }
          await new Promise((resolve) => setTimeout(resolve, 300));
        }
        return events;
      }
    }
  }

  private async get<T>(
    url: string,
    params?: Record<string, string | number>,
  ): Promise<T> {
    const response = await firstValueFrom(
      this.httpService.get<T>(url, {
        params,
        headers: {
          'User-Agent': CRAWLER_USER_AGENT,
          'Accept-Language': 'de-AT,de;q=0.9',
        },
        timeout: 20000,
        // Keep raw text for HTML, iCal and RSS; JSON APIs are parsed below
        responseType: 'text',
      }),
    );
    const body = response.data as unknown as string;
    const contentType = String(response.headers?.['content-type'] ?? '');
    if (contentType.includes('json')) {
      return JSON.parse(body) as T;
    }
    return body as unknown as T;
  }

  private absolute(link: string, base: string): string {
    return new URL(link.replace(/&amp;/g, '&'), base).toString();
  }
}
