import { describe, it, expect } from "vitest";
import { getPageCopy } from "./page-copy";

const base = { category: "all", onlyFree: false, quickFilter: "all" as const, language: "de" as const };

describe("getPageCopy", () => {
  it("gives the home page a German H1 about today's events", () => {
    const copy = getPageCopy({ ...base, pathname: "/" });
    expect(copy.heading).toBe("Events heute in Wien: Konzerte, Partys & Kultur");
    expect(copy.intro).toBeTruthy();
  });

  it("follows the active category and day", () => {
    expect(getPageCopy({ ...base, pathname: "/category/nightlife", category: "Nightlife" }).heading).toBe(
      "Clubs & Partys heute in Wien"
    );
    expect(
      getPageCopy({ ...base, pathname: "/category/concerts", category: "Music", quickFilter: "tomorrow" }).heading
    ).toBe("Konzerte & Live-Musik morgen in Wien");
  });

  it("covers free and tomorrow pages", () => {
    expect(getPageCopy({ ...base, pathname: "/category/free", onlyFree: true }).heading).toBe(
      "Gratis Events heute in Wien"
    );
    expect(getPageCopy({ ...base, pathname: "/tomorrow", quickFilter: "tomorrow" }).heading).toBe(
      "Events morgen in Wien"
    );
  });

  it("names the venue on venue pages", () => {
    expect(getPageCopy({ ...base, pathname: "/venue/flex" }).heading).toBe("Flex: Programm heute & morgen");
  });

  it("switches to English", () => {
    expect(getPageCopy({ ...base, pathname: "/", language: "en" }).heading).toBe(
      "Events in Vienna today: concerts, parties & culture"
    );
    expect(
      getPageCopy({ ...base, pathname: "/category/nightlife", category: "Nightlife", language: "en" }).heading
    ).toBe("Clubs & parties in Vienna today");
  });
});
