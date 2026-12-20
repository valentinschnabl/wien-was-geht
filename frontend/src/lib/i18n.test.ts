import { describe, it, expect } from "vitest";
import { translations, normalizeCategory, getCategoryLabel, getCategoryIcon } from "./i18n";

describe("i18n Localization Dictionaries", () => {
  it("should contain complete translation entries for both German and English", () => {
    expect(translations.de).toBeDefined();
    expect(translations.en).toBeDefined();

    expect(translations.de.appTitle).toContain("WienWasGeht");
    expect(translations.en.appTitle).toContain("WienWasGeht");
    expect(translations.de.statusLive).toBe("JETZT");
    expect(translations.en.statusLive).toBe("NOW");
    expect(translations.de.statsNow).toBe("Jetzt");
    expect(translations.en.statsNow).toBe("Now");
    expect(translations.de.shareEvent).toBe("Event teilen");
    expect(translations.en.shareEvent).toBe("Share Event");
    expect(translations.de.shareSuccess).toContain("Zwischenablage");
    expect(translations.en.shareSuccess).toContain("clipboard");
  });

  it("should contain correct Impressum legal owner, Gewerbenummer and contact details", () => {
    expect(translations.de.imprintText).toContain("Valentin Schnabl");
    expect(translations.de.imprintText).toContain("Margaretenstraße 89/2");
    expect(translations.de.imprintText).toContain("40023236");
    expect(translations.de.imprintText).toContain("valentin-schnabl.at");
    // Stadt Wien open data is CC BY 4.0: source and licence must be named
    expect(translations.de.imprintText).toContain("Stadt Wien – data.wien.gv.at");
    expect(translations.de.imprintText).toContain("CC BY 4.0");
    // § 5 ECG details for a trade-licensed operator
    expect(translations.de.imprintText).toContain("Wirtschaftskammer Wien");
    expect(translations.de.imprintText).toContain("ris.bka.gv.at");
    expect(translations.de.imprintText).toContain("simplyycoding@gmail.com");
    // Rausgegangen was dropped as a source (bot protection); venue feeds were added
    expect(translations.de.imprintText).not.toContain("Rausgegangen");
    expect(translations.de.imprintText).toContain("Kabarett Niedermair");
    expect(translations.de.imprintText).toContain("WARDA Wien");

    expect(translations.en.imprintText).toContain("Valentin Schnabl");
    expect(translations.en.imprintText).toContain("40023236");
    expect(translations.en.imprintText).toContain("valentin-schnabl.at");
    expect(translations.en.imprintText).toContain("simplyycoding@gmail.com");
    expect(translations.en.imprintText).not.toContain("Rausgegangen");
    expect(translations.en.imprintText).toContain("Austrian Film Museum");
    expect(translations.en.imprintText).toContain("WARDA Vienna");
  });

  it("should correctly format distance string in German and English", () => {
    expect(translations.de.distanceAway(2.45)).toBe("2.5 km entfernt");
    expect(translations.en.distanceAway(2.45)).toBe("2.5 km away");
  });

  it("should format upcoming status strings correctly", () => {
    expect(translations.de.statusUpcoming("18:30")).toContain("18:30");
    expect(translations.en.statusUpcoming("18:30")).toContain("18:30");
  });

  it("should contain translation entries for Free Admission filter and badge", () => {
    expect(translations.de.filterFree).toBe("Eintritt frei");
    expect(translations.en.filterFree).toBe("Free Entry");
    expect(translations.de.badgeFree).toBe("EINTRITT FREI");
    expect(translations.en.badgeFree).toBe("FREE ENTRY");
  });

  it("should contain translation entries for Support / Donation card", () => {
    expect(translations.de.supportCardTitle).toContain("WienWasGeht");
    expect(translations.en.supportCardTitle).toContain("WienWasGeht");
    expect(translations.de.supportCardDesc).toContain("werbefrei");
    expect(translations.en.supportCardDesc).toContain("ad-free");
    expect(translations.de.supportCardButton).toContain("Bier");
    expect(translations.en.supportCardButton).toContain("beer");
    expect(translations.de.supportCardButton).not.toContain("3");
    expect(translations.en.supportCardButton).not.toContain("3");
  });

  it("should normalize and label categories correctly", () => {
    expect(normalizeCategory("Konzert")).toBe("Music");
    expect(normalizeCategory("Party")).toBe("Nightlife");
    expect(normalizeCategory("Kinder")).toBe("Family");
    expect(normalizeCategory("Sport")).toBe("Sports");
    expect(normalizeCategory("Kulinarik")).toBe("Culinary");
    expect(normalizeCategory("Theater")).toBe("Culture");

    expect(getCategoryLabel("Music", "de")).toBe("Musik");
    expect(getCategoryLabel("Music", "en")).toBe("Music");
    expect(getCategoryLabel("Nightlife", "de")).toBe("Nightlife");
    expect(getCategoryLabel("Family", "de")).toBe("Familie");
    expect(getCategoryLabel("Culture", "de")).toBe("Kultur");
    expect(getCategoryLabel("Sports", "de")).toBe("Sport");
    expect(getCategoryLabel("Culinary", "de")).toBe("Kulinarik");

    expect(getCategoryIcon("Music")).toBe("fa-music");
    expect(getCategoryIcon("Nightlife")).toBe("fa-martini-glass-citrus");
    expect(getCategoryIcon("Culture")).toBe("fa-palette");
    expect(getCategoryIcon("Family")).toBe("fa-people-roof");
    expect(getCategoryIcon("Sports")).toBe("fa-person-running");
    expect(getCategoryIcon("Culinary")).toBe("fa-utensils");
    expect(getCategoryIcon("Unknown")).toBe("fa-palette");
  });

  it("privacy policy names every recipient of visitor data and the complaint authority", () => {
    for (const lang of ["de", "en"] as const) {
      const text = translations[lang].privacyText;
      for (const name of ["Vercel", "Render", "Cloudflare", "Esri", "dsb.gv.at", "Art. 21", "Data Privacy Framework"]) {
        expect(text).toContain(name);
      }
      expect(text).not.toContain("anonymisiert");
    }
  });
});
