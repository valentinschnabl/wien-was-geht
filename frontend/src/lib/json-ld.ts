/**
 * Serializes structured data for a <script type="application/ld+json"> tag.
 *
 * JSON.stringify does not escape "<", so an event title or description from a
 * third-party source containing "</script><script>…" would close the tag and
 * run as code on our page (stored XSS). Replacing "<" with its JSON unicode
 * escape keeps the data identical for parsers while making it impossible to
 * break out of the script element. See the Next.js JSON-LD guide.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
