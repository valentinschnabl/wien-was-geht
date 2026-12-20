import type { Metadata } from "next";
import { VenuePage, venueMetadata, venueStaticParams } from "@/lib/site-pages";

// Cache the rendered page and refresh it every 5 minutes (ISR). Filters in the
// query string (?when=, ?free=, ?category=, ?event=) are applied in the browser.
export const revalidate = 300;

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  return venueStaticParams();
}

// English venue hub
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return venueMetadata(slug, "en");
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <VenuePage slug={slug} lang="en" />;
}
