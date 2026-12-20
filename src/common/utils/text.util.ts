/** Maximum length of event descriptions we publish (site, API and structured data). */
export const DESCRIPTION_TEASER_MAX = 280;

/**
 * Shortens a third-party event description to a teaser.
 *
 * Descriptions belong to the organisers and platforms they come from; we only
 * show a short excerpt and link to the original listing for the full text.
 * Cuts at the last sentence end (or else the last word) before the limit.
 */
export function toTeaser(
  text: string | null | undefined,
  max = DESCRIPTION_TEASER_MAX,
): string | null {
  if (!text) return null;
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return null;
  if (clean.length <= max) return clean;

  const slice = clean.slice(0, max);
  const sentenceEnd = Math.max(
    slice.lastIndexOf('. '),
    slice.lastIndexOf('! '),
    slice.lastIndexOf('? '),
  );
  if (sentenceEnd >= max * 0.5) {
    return slice.slice(0, sentenceEnd + 1);
  }
  const wordEnd = slice.lastIndexOf(' ');
  return `${slice.slice(0, wordEnd > 0 ? wordEnd : max).replace(/[\s,;:–-]+$/, '')}…`;
}
