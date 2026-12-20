import { MetadataRoute } from "next";
import { CATEGORIES_CONFIG, LOCATIONS_CONFIG } from "@/lib/events";
import { localizePath } from "@/lib/routing";

/**
 * Every page in German (root) and English (/en), each listing both language
 * versions as hreflang alternates. /weekend is noindex and left out.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.wienwasgeht.at";
  const now = new Date();

  const pages: Array<{
    path: string;
    changeFrequency: "hourly" | "daily";
    priority: number;
  }> = [
    { path: "/", changeFrequency: "hourly", priority: 1.0 },
    { path: "/tomorrow", changeFrequency: "daily", priority: 0.9 },
    ...Object.keys(CATEGORIES_CONFIG).map((slug) => ({
      path: `/category/${slug}`,
      changeFrequency: "daily" as const,
      priority: 0.9,
    })),
    ...Object.keys(LOCATIONS_CONFIG).map((slug) => ({
      path: `/venue/${slug}`,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
  ];

  const url = (path: string, lang: "de" | "en") => {
    const localized = localizePath(path, lang);
    return localized === "/" ? baseUrl : `${baseUrl}${localized}`;
  };

  return pages.flatMap(({ path, changeFrequency, priority }) => {
    const alternates = {
      languages: {
        "de-AT": url(path, "de"),
        en: url(path, "en"),
        "x-default": url(path, "de"),
      },
    };
    return [
      { url: url(path, "de"), lastModified: now, changeFrequency, priority, alternates },
      // English pages slightly below their German originals
      { url: url(path, "en"), lastModified: now, changeFrequency, priority: Math.round(priority * 0.8 * 10) / 10, alternates },
    ];
  });
}
