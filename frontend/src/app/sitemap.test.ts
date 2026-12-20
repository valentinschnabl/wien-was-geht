import { describe, it, expect } from "vitest";
import sitemap from "./sitemap";
import { CATEGORIES_CONFIG, LOCATIONS_CONFIG } from "@/lib/events";

const site = "https://www.wienwasgeht.at";

describe("sitemap.ts — XML Sitemap Generation", () => {
  it("should list every page in German and English", () => {
    const entries = sitemap();
    const pagesPerLanguage = 2 + Object.keys(CATEGORIES_CONFIG).length + Object.keys(LOCATIONS_CONFIG).length; // home, /tomorrow
    expect(entries).toHaveLength(pagesPerLanguage * 2);
  });

  it("should list the German and English homepage with hreflang alternates", () => {
    const entries = sitemap();
    const de = entries.find((e) => e.url === site);
    const en = entries.find((e) => e.url === `${site}/en`);

    expect(de?.priority).toBe(1.0);
    expect(de?.changeFrequency).toBe("hourly");
    expect(en).toBeDefined();
    const languages = { "de-AT": site, en: `${site}/en`, "x-default": site };
    expect(de?.alternates).toEqual({ languages });
    expect(en?.alternates).toEqual({ languages });
  });

  it("should not contain old ?lang=en URLs or the noindex /weekend page", () => {
    const urls = sitemap().map((e) => e.url);
    expect(urls.some((u) => u.includes("?lang="))).toBe(false);
    expect(urls.some((u) => u.endsWith("/weekend"))).toBe(false);
    expect(urls).toContain(`${site}/tomorrow`);
    expect(urls).toContain(`${site}/en/tomorrow`);
  });

  it("should include every category and venue hub in both languages", () => {
    const urls = sitemap().map((e) => e.url);
    for (const slug of Object.keys(CATEGORIES_CONFIG)) {
      expect(urls).toContain(`${site}/category/${slug}`);
      expect(urls).toContain(`${site}/en/category/${slug}`);
    }
    for (const slug of Object.keys(LOCATIONS_CONFIG)) {
      expect(urls).toContain(`${site}/venue/${slug}`);
      expect(urls).toContain(`${site}/en/venue/${slug}`);
    }
  });
});
