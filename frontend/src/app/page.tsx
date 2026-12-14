import EventMap from "@/components/EventMap";
import {
  getInitialEvents,
  generateEventJsonLd,
  siteUrl,
  SLUG_TO_CATEGORY,
} from "@/lib/events";
import { serializeJsonLd } from "@/lib/json-ld";

type Props = {
  searchParams?: Promise<{ when?: string; free?: string; category?: string; lang?: string; event?: string }>;
};

export default async function Home({ searchParams }: Props) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const isTomorrow = resolvedSearchParams.when === "tomorrow";
  const isLive = resolvedSearchParams.when === "live";
  const isFree = resolvedSearchParams.free === "true";
  const categorySlug = resolvedSearchParams.category;
  const initialCategory = categorySlug ? SLUG_TO_CATEGORY[categorySlug] : undefined;

  const initialEvents = await getInitialEvents();
  const eventJsonLd = generateEventJsonLd(initialEvents, siteUrl);

  return (
    <main className="main-wrapper">
      {eventJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(eventJsonLd) }}
        />
      )}

      <EventMap
        initialEvents={initialEvents}
        initialCategory={initialCategory}
        initialOnlyFree={isFree}
        initialQuickFilter={isTomorrow ? "tomorrow" : isLive ? "live" : undefined}
      />
    </main>
  );
}
