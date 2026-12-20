import { describe, it, expect } from "vitest";
import {
  generateStaticParams as generateCategoryStaticParams,
  generateMetadata as generateCategoryMetadata,
} from "./category/[slug]/page";
import { generateMetadata as generateEnCategoryMetadata } from "./en/category/[slug]/page";
import {
  generateStaticParams as generateVenueStaticParams,
  generateMetadata as generateVenueMetadata,
} from "./venue/[slug]/page";
import { generateMetadata as generateEnVenueMetadata } from "./en/venue/[slug]/page";
import { metadata as homeMetadata } from "./page";
import { metadata as enHomeMetadata } from "./en/page";
import { metadata as tomorrowMetadata } from "./tomorrow/page";
import { metadata as enTomorrowMetadata } from "./en/tomorrow/page";
import { metadata as weekendMetadata } from "./weekend/page";
import { CATEGORIES_CONFIG, LOCATIONS_CONFIG } from "@/lib/events";

const site = "https://www.wienwasgeht.at";

describe("Hub Pages — Static Generation & Metadata", () => {
  describe("Homepages", () => {
    it("German and English homepages each have their own canonical and link to each other", () => {
      expect(homeMetadata.alternates?.canonical).toBe(site);
      expect(enHomeMetadata.alternates?.canonical).toBe(`${site}/en`);
      const languages = { "de-AT": site, en: `${site}/en`, "x-default": site };
      expect(homeMetadata.alternates?.languages).toEqual(languages);
      expect(enHomeMetadata.alternates?.languages).toEqual(languages);
      expect(homeMetadata.openGraph).toMatchObject({ locale: "de_AT" });
      expect(enHomeMetadata.openGraph).toMatchObject({ locale: "en_US" });
    });
  });

  describe("Category Hubs (/category/[slug] and /en/category/[slug])", () => {
    it("should generate static parameters for all categories", async () => {
      const params = await generateCategoryStaticParams();
      expect(params.map((p) => p.slug)).toEqual(Object.keys(CATEGORIES_CONFIG));
    });

    it("should give the German page German text and the English page English text", async () => {
      const de = await generateCategoryMetadata({ params: Promise.resolve({ slug: "nightlife" }) });
      const en = await generateEnCategoryMetadata({ params: Promise.resolve({ slug: "nightlife" }) });

      expect(de.title).toContain("Clubs & Partys in Wien");
      expect(de.alternates?.canonical).toBe(`${site}/category/nightlife`);
      expect(en.title).toContain("Clubs & Nightlife in Vienna");
      expect(en.alternates?.canonical).toBe(`${site}/en/category/nightlife`);
      expect(en.alternates?.languages).toEqual({
        "de-AT": `${site}/category/nightlife`,
        en: `${site}/en/category/nightlife`,
        "x-default": `${site}/category/nightlife`,
      });
      expect(de.openGraph).toMatchObject({ siteName: "WienWasGeht" });
    });

    it("should return empty metadata for unknown category slug", async () => {
      const meta = await generateCategoryMetadata({
        params: Promise.resolve({ slug: "non-existent-category" }),
      });
      expect(meta).toEqual({});
    });
  });

  describe("Venue Hubs (/venue/[slug] and /en/venue/[slug])", () => {
    it("should generate static parameters for all venues", async () => {
      const params = await generateVenueStaticParams();
      expect(params.map((p) => p.slug)).toEqual(Object.keys(LOCATIONS_CONFIG));
    });

    it("should have language-specific titles and canonicals", async () => {
      const de = await generateVenueMetadata({ params: Promise.resolve({ slug: "arena-wien" }) });
      const en = await generateEnVenueMetadata({ params: Promise.resolve({ slug: "arena-wien" }) });

      expect(de.title).toContain("Arena Wien — Programm");
      expect(de.alternates?.canonical).toBe(`${site}/venue/arena-wien`);
      expect(en.title).toContain("Arena Wien — Concerts");
      expect(en.alternates?.canonical).toBe(`${site}/en/venue/arena-wien`);
      expect(de.keywords).toBeUndefined();
    });

    it("should return empty metadata for unknown venue slug", async () => {
      const meta = await generateVenueMetadata({
        params: Promise.resolve({ slug: "non-existent-venue" }),
      });
      expect(meta).toEqual({});
    });
  });

  describe("Time Hubs (/tomorrow and /weekend)", () => {
    it("should configure German and English metadata for tomorrow", () => {
      expect(tomorrowMetadata.title).toContain("Events morgen in Wien");
      expect(tomorrowMetadata.alternates?.canonical).toBe(`${site}/tomorrow`);
      expect(enTomorrowMetadata.title).toContain("Events Tomorrow in Vienna");
      expect(enTomorrowMetadata.alternates?.canonical).toBe(`${site}/en/tomorrow`);
      expect(tomorrowMetadata.openGraph?.images).toBeDefined();
    });

    it("should configure SEO metadata for '/weekend'", () => {
      expect(weekendMetadata.title).toContain("Weekend Events in Vienna");
      expect(weekendMetadata.alternates?.canonical).toBe(`${site}/weekend`);
      expect(weekendMetadata.openGraph?.images).toBeDefined();
      // Duplicates the homepage most of the week, so it stays out of search
      expect(weekendMetadata.robots).toEqual({ index: false, follow: true });
    });
  });
});
