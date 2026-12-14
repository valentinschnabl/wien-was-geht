import { HttpModule, HttpService } from '@nestjs/axios';
import { Test, TestingModule } from '@nestjs/testing';
import { of, throwError } from 'rxjs';
import { AxiosResponse } from 'axios';
import { VENUE_FEEDS, VenueFeedsService } from './venue-feeds.service';
import {
  TimeWindow,
  VenueFeedConfig,
  overlapsWindow,
  parseIcs,
  parseIcsEvents,
  parseJsonLdEvents,
  parseLocalOrOffsetDate,
  parseTribeEvents,
  stripHtml,
  viennaTwoDayWindow,
} from './venue-feeds.parsers';

const venue: VenueFeedConfig = {
  key: 'test',
  venueName: 'Test Venue',
  lat: 48.2,
  lng: 16.37,
  category: 'Music',
  pageUrl: 'https://venue.example/programm',
};

// Monday 14 Dec 2026 00:00 to Tuesday 15 Dec 23:59:59 in Vienna (CET, UTC+1)
const window: TimeWindow = {
  start: new Date('2026-12-13T23:00:00.000Z'),
  end: new Date('2026-12-15T22:59:59.000Z'),
};

describe('venue feed parsers', () => {
  it('builds the 48h window in Vienna time', () => {
    const w = viennaTwoDayWindow(new Date('2026-12-14T10:00:00Z'));
    expect(w.start.toISOString()).toBe('2026-12-13T23:00:00.000Z');
    expect(w.end.toISOString()).toBe('2026-12-15T22:59:59.000Z');
  });

  it('treats offset-less times as Vienna local time', () => {
    expect(parseLocalOrOffsetDate('2026-12-15T18:15').toISOString()).toBe(
      '2026-12-15T17:15:00.000Z',
    );
    expect(
      parseLocalOrOffsetDate('2026-12-31T21:00:00+01:00').toISOString(),
    ).toBe('2026-12-31T20:00:00.000Z');
  });

  it('keeps events that overlap the window and drops others', () => {
    expect(overlapsWindow(new Date('2026-12-14T19:00:00Z'), null, window)).toBe(
      true,
    );
    expect(overlapsWindow(new Date('2026-12-17T19:00:00Z'), null, window)).toBe(
      false,
    );
    // Started before, still running
    expect(
      overlapsWindow(
        new Date('2026-12-10T10:00:00Z'),
        new Date('2026-12-20T10:00:00Z'),
        window,
      ),
    ).toBe(true);
  });

  it('strips HTML and entities from descriptions', () => {
    expect(
      stripHtml('<p>Jazz&nbsp;Session &amp; <strong>Jam</strong></p>'),
    ).toBe('Jazz Session & Jam');
    expect(stripHtml('')).toBeNull();
  });

  describe('parseTribeEvents (WordPress events API)', () => {
    const data = {
      events: [
        {
          id: 101,
          title: 'Jzzam',
          description: '<p><strong>Jazz Session</strong></p>',
          url: 'https://loop.co.at/event/jzzam/',
          utc_start_date: '2026-12-14 19:30:00',
          utc_end_date: '2026-12-14 22:30:00',
          cost: 'freie Spende',
          cost_details: { values: ['freie-spende'] },
        },
        {
          id: 102,
          title: 'Gospel United',
          url: 'https://www.reigen.at/event/gospel/',
          utc_start_date: '2026-12-15 19:30:00',
          utc_end_date: '2026-12-15 22:30:00',
          cost: '25€ – 28€',
          cost_details: { values: ['25', '28'] },
        },
        {
          id: 103,
          title: 'Next week',
          utc_start_date: '2026-12-21 19:30:00',
        },
      ],
    };

    it('maps events in the window with UTC times, links and pricing', () => {
      const events = parseTribeEvents(data, venue, window);
      expect(events).toHaveLength(2);

      expect(events[0]).toMatchObject({
        externalId: 'venuefeed-test-101',
        provider: 'VENUE_FEEDS',
        title: 'Jzzam',
        description: 'Jazz Session',
        url: 'https://loop.co.at/event/jzzam/',
        venueName: 'Test Venue',
        latitude: 48.2,
        longitude: 16.37,
        category: 'Music',
        imageUrl: null,
        isFree: true,
      });
      expect((events[0].startTime as Date).toISOString()).toBe(
        '2026-12-14T19:30:00.000Z',
      );

      expect(events[1].isFree).toBe(false);
    });

    it('returns nothing for an empty or missing response', () => {
      expect(parseTribeEvents(null, venue, window)).toEqual([]);
      expect(parseTribeEvents({}, venue, window)).toEqual([]);
    });
  });

  describe('parseJsonLdEvents (schema.org Event)', () => {
    const html = `
      <html><head>
      <script type="application/ld+json">{"@context":"https://schema.org","@type":"Event","name":"Eröffnung BEFORE DARK","startDate":"2026-12-15T19:00","endDate":"2026-12-15T22:00","description":""}</script>
      <script type="application/ld+json">[{"@type":"Event","name":"Kabarett Abend","startDate":"2026-12-14T19:30:00+01:00","offers":{"@type":"Offer","url":"https://venue.example/buchen/1","price":"28"}},
        {"@type":"Event","name":"Kabarett Abend","startDate":"2026-12-14T19:30:00+01:00"},
        {"@type":"Event","name":"Silvester","startDate":"2026-12-31T21:00:00+01:00"}]</script>
      <script type="application/ld+json">{not valid json</script>
      </head></html>`;

    it('extracts events in the window, de-duplicated, with offer links', () => {
      const events = parseJsonLdEvents(html, venue, window);
      expect(events.map((e) => e.title)).toEqual([
        'Eröffnung BEFORE DARK',
        'Kabarett Abend',
      ]);

      expect((events[0].startTime as Date).toISOString()).toBe(
        '2026-12-15T18:00:00.000Z',
      );
      expect(events[0].url).toBe('https://venue.example/programm'); // falls back to the programme page
      expect(events[1].url).toBe('https://venue.example/buchen/1');
      expect(events[1].isFree).toBe(false);
    });
  });

  describe('iCal', () => {
    const ics = [
      'BEGIN:VCALENDAR',
      'BEGIN:VEVENT',
      'UID:Filmmuseum_1@filmmuseum.at',
      'DTSTART:20261214T170000Z',
      'DTEND:20261214T182600Z',
      'SUMMARY:Das Cabinet des Dr. Caligari | Durch die Nacht',
      'DESCRIPTION:Stummfilm\\, 1920\\nmit Live-Musik',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:d50ac011-f2ad',
      'DTSTART:20261215T090000',
      'DTEND:20261215T100000',
      'SUMMARY:Tastenzauber – Klavier-Hits',
      'DESCRIPTION:Das große Klavierkonzert für Menschen ab 5 Jahren. Bei die',
      ' sem Programm dreht sich alles um Tasten.',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:later',
      'DTSTART;VALUE=DATE:20261224',
      'SUMMARY:Heiliger Abend',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    it('parses UTC, floating local and all-day dates, folded lines and escapes', () => {
      const parsed = parseIcs(ics);
      expect(parsed).toHaveLength(3);
      expect(parsed[0].start?.toISOString()).toBe('2026-12-14T17:00:00.000Z');
      expect(parsed[0].description).toBe('Stummfilm, 1920\nmit Live-Musik');
      expect(parsed[1].start?.toISOString()).toBe('2026-12-15T08:00:00.000Z'); // 09:00 Vienna
      expect(parsed[1].description).toContain('Bei diesem Programm');
      expect(parsed[2].start?.toISOString()).toBe('2026-12-23T23:00:00.000Z'); // midnight Vienna
    });

    it('turns VEVENTs in the window into events', () => {
      const events = parseIcsEvents(ics, venue, window);
      expect(events.map((e) => e.title)).toEqual([
        'Das Cabinet des Dr. Caligari | Durch die Nacht',
        'Tastenzauber – Klavier-Hits',
      ]);
      expect(events[0].externalId).toBe(
        'venuefeed-test-filmmuseum-1-filmmuseum-at',
      );
    });
  });
});

describe('VenueFeedsService', () => {
  let service: VenueFeedsService;
  let httpService: HttpService;

  const response = (data: string, contentType = 'text/html'): AxiosResponse =>
    ({
      data,
      status: 200,
      statusText: 'OK',
      headers: { 'content-type': contentType },
      config: {} as any,
    }) as AxiosResponse;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [HttpModule],
      providers: [VenueFeedsService],
    }).compile();
    service = module.get(VenueFeedsService);
    httpService = module.get(HttpService);
  });

  it('only lists venues with fixed coordinates and a programme link', () => {
    for (const feed of VENUE_FEEDS) {
      expect(feed.lat).toBeGreaterThan(48.1);
      expect(feed.lat).toBeLessThan(48.33);
      expect(feed.lng).toBeGreaterThan(16.2);
      expect(feed.lng).toBeLessThan(16.55);
      expect(feed.pageUrl).toMatch(/^https:\/\//);
    }
  });

  it('keeps other venues when one feed fails', async () => {
    const now = new Date();
    const inOneHour = new Date(now.getTime() + 3600000);
    const utc = (d: Date) => d.toISOString().replace('T', ' ').slice(0, 19);

    jest.spyOn(httpService, 'get').mockImplementation((url: string) => {
      if (url.includes('reigen.at')) {
        return of(
          response(
            JSON.stringify({
              events: [
                { id: 1, title: 'Reigen Live', utc_start_date: utc(inOneHour) },
              ],
            }),
            'application/json; charset=UTF-8',
          ),
        );
      }
      return throwError(() => new Error('503 Service Unavailable'));
    });

    const events = await service.fetchEvents();
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      title: 'Reigen Live',
      venueName: 'Reigen',
      provider: 'VENUE_FEEDS',
    });
  });
});
