export type LegalKind = "imprint" | "privacy";
export type LegalLang = "de" | "en";

/** Imprint and privacy pages have different slugs per language. */
export const LEGAL_PATHS: Record<LegalKind, Record<LegalLang, string>> = {
  imprint: { de: "/impressum", en: "/en/imprint" },
  privacy: { de: "/datenschutz", en: "/en/privacy" },
};
