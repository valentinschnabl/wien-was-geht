import { describe, it, expect } from "vitest";
import { serializeJsonLd } from "./json-ld";
import { generateEventJsonLd, siteUrl } from "./events";

describe("serializeJsonLd", () => {
  const attack = '</script><script>alert(document.cookie)</script><!--';

  it("cannot be used to close the script tag (stored XSS via event data)", () => {
    const jsonLd = generateEventJsonLd(
      [
        {
          id: "evil",
          title: attack,
          description: `Nice party ${attack}`,
          startTime: "2026-12-18T21:00:00.000Z",
          venueName: "<b>Club</b>",
        },
      ],
      siteUrl
    );

    const html = serializeJsonLd(jsonLd);
    expect(html).not.toContain("<");
    expect(html).not.toMatch(/<\/script/i);
    expect(html).toContain("\\u003c/script>");
  });

  it("keeps the data identical for JSON parsers (search engines)", () => {
    const data = { name: attack, nested: ["a < b", { x: "<tag>" }] };
    expect(JSON.parse(serializeJsonLd(data))).toEqual(data);
  });
});
