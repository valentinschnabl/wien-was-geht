import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { Prisma } from '@prisma/client';
import { IEventProvider } from '../../interfaces/event-provider.interface';
import { resolveViennaVenueCoordinates } from '../../common/constants/vienna-venues';
import { createViennaDate } from '../../common/utils/time.util';

interface RAEventListing {
  id: string;
  event: {
    id: string;
    title: string;
    startTime: string;
    endTime?: string;
    contentUrl?: string;
    images?: Array<{
      id: string;
      filename: string;
      type?: string;
    }>;
    venue?: {
      id: string;
      name: string;
      address?: string;
      location?: {
        latitude?: number;
        longitude?: number;
      };
    };
  };
}

// Resident Advisor area id for Vienna (look up via `area(areaUrlName: "vienna", countryUrlCode: "at")`).
// Note: the old id 44 now points to Paris.
export const RA_VIENNA_AREA_ID = 450;

/** Parses an RA timestamp. Offset-less values are Vienna local time; values with an offset are kept as-is. */
export function parseRaLocalTime(value: string): Date {
  if (/(Z|[+-]\d{2}:?\d{2})$/.test(value)) {
    return new Date(value);
  }
  const [datePart, timePart = '00:00:00'] = value.split('T');
  return createViennaDate(datePart, timePart);
}

@Injectable()
export class ResidentAdvisorService implements IEventProvider {
  private readonly logger = new Logger(ResidentAdvisorService.name);
  private readonly graphqlEndpoint = 'https://ra.co/graphql';

  constructor(private readonly httpService: HttpService) {}

  async fetchEvents(): Promise<Prisma.EventCreateInput[]> {
    this.logger.log(
      'Fetching Vienna electronic & nightlife events from Resident Advisor...',
    );

    // RA lists events per Vienna calendar day; fetch today and tomorrow (48h window)
    const viennaDate = (offsetDays: number) =>
      new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Vienna' }).format(
        new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000),
      );

    const query = `
      query GET_EVENT_LISTINGS($filters: FilterInputDtoInput, $pageSize: Int, $page: Int) {
        eventListings(filters: $filters, pageSize: $pageSize, page: $page) {
          data {
            id
            event {
              id
              title
              startTime
              endTime
              contentUrl
              images {
                id
                filename
                type
              }
              venue {
                id
                name
                address
                location {
                  latitude
                  longitude
                }
              }
            }
          }
          totalResults
        }
      }
    `;

    const variables = {
      filters: {
        areas: { eq: RA_VIENNA_AREA_ID },
        listingDate: { gte: viennaDate(0), lte: viennaDate(1) },
      },
      pageSize: 100,
      page: 1,
    };

    try {
      const response = await firstValueFrom(
        this.httpService.post<any>(
          this.graphqlEndpoint,
          {
            query,
            variables,
          },
          {
            headers: {
              'Content-Type': 'application/json',
              'User-Agent':
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
              Referer: 'https://ra.co/events/at/vienna',
            },
            timeout: 10000,
          },
        ),
      );

      const errors = response.data?.errors;
      if (Array.isArray(errors) && errors.length > 0) {
        // RA's GraphQL answers schema errors with HTTP 200, so surface them instead of silently returning 0 events
        this.logger.error(
          `Resident Advisor GraphQL error: ${errors.map((e: { message?: string }) => e.message).join('; ')}`,
        );
        return [];
      }

      const items = response.data?.data?.eventListings?.data ?? [];
      this.logger.log(
        `Fetched ${items.length} raw event listings from Resident Advisor.`,
      );

      const normalizedEvents: Prisma.EventCreateInput[] = [];

      for (const item of items) {
        const ev = item.event;
        if (!ev || !ev.id || !ev.title || !ev.startTime) {
          continue;
        }

        // RA returns Vienna local times without a UTC offset (e.g. "2026-12-18T23:00:00.000")
        const startTime = parseRaLocalTime(ev.startTime);
        const endTime = ev.endTime ? parseRaLocalTime(ev.endTime) : null;
        const venueName = ev.venue?.name || 'Wien';

        // Resolve coordinates: try in-memory first, then API coordinates, then Nominatim geocoding
        let lat = ev.venue?.location?.latitude ?? 0;
        let lng = ev.venue?.location?.longitude ?? 0;

        const inMemory =
          resolveViennaVenueCoordinates(ev.venue?.name) ||
          resolveViennaVenueCoordinates(ev.venue?.address);
        if (inMemory) {
          lat = inMemory.lat;
          lng = inMemory.lng;
        } else if (lat === 0 || lng === 0) {
          const address = ev.venue?.address || ev.venue?.name;
          if (address) {
            const coords = await this.geocodeAddress(address);
            lat = coords.lat;
            lng = coords.lng;
          }
        }

        if (isNaN(lat)) lat = 0;
        if (isNaN(lng)) lng = 0;

        const eventUrl = ev.contentUrl
          ? ev.contentUrl.startsWith('http')
            ? ev.contentUrl
            : `https://ra.co${ev.contentUrl}`
          : 'https://ra.co/events/at/vienna';

        // Extract flyer / cover image from images array
        let imageUrl: string | null = null;
        if (Array.isArray(ev.images) && ev.images.length > 0) {
          const flyer =
            ev.images.find((img) => img.type === 'FLYERFRONT') || ev.images[0];
          if (flyer?.filename) {
            imageUrl = flyer.filename.startsWith('http')
              ? flyer.filename
              : `https://images.ra.co/images/events/flyer/${flyer.filename}`;
          }
        }

        normalizedEvents.push({
          externalId: `ra-${ev.id}`,
          provider: 'RESIDENT_ADVISOR',
          title: ev.title,
          description: ev.contentUrl
            ? `Event on Resident Advisor: https://ra.co${ev.contentUrl}`
            : 'Vienna electronic music event on Resident Advisor.',
          category: 'Nightlife',
          url: eventUrl,
          imageUrl,
          startTime,
          endTime,
          venueName,
          latitude: lat,
          longitude: lng,
          isFree: false,
        });
      }

      this.logger.log(
        `Normalized ${normalizedEvents.length} events from Resident Advisor for today and tomorrow.`,
      );
      return normalizedEvents;
    } catch (error) {
      this.logger.error('Failed to fetch events from Resident Advisor', error);
      return [];
    }
  }

  private async geocodeAddress(
    address: string,
  ): Promise<{ lat: number; lng: number }> {
    const fastResolved = resolveViennaVenueCoordinates(address);
    if (fastResolved) return fastResolved;

    const query = `${address}, Wien`;
    try {
      const response = await firstValueFrom(
        this.httpService.get<any>(
          'https://nominatim.openstreetmap.org/search',
          {
            headers: {
              'User-Agent':
                'WienWasGehtEventsApp/1.0 (simplyycoding@gmail.com)',
            },
            params: {
              q: query,
              format: 'json',
              limit: 1,
            },
            timeout: 4000,
          },
        ),
      );

      const data = response.data;
      if (Array.isArray(data) && data.length > 0) {
        const lat = parseFloat(data[0].lat);
        const lng = parseFloat(data[0].lon);
        if (!isNaN(lat) && !isNaN(lng)) {
          return { lat, lng };
        }
      }
    } catch (err) {
      this.logger.debug(
        `Nominatim lookup failed for "${query}": ${(err as Error).message}`,
      );
    }

    return { lat: 0, lng: 0 };
  }
}
