import type { ReactNode } from "react";
import type { Metadata } from "next";
import { siteUrl } from "@/lib/events";

import { LEGAL_PATHS, type LegalKind, type LegalLang } from "@/lib/legal-paths";

export { LEGAL_PATHS };

export function legalMetadata(kind: LegalKind, lang: LegalLang, title: string): Metadata {
  const url = `${siteUrl}${LEGAL_PATHS[kind][lang]}`;
  return {
    title,
    alternates: {
      canonical: url,
      languages: {
        "de-AT": `${siteUrl}${LEGAL_PATHS[kind].de}`,
        en: `${siteUrl}${LEGAL_PATHS[kind].en}`,
        "x-default": `${siteUrl}${LEGAL_PATHS[kind].de}`,
      },
    },
    // Reachable for everyone, but not worth a place in search results
    robots: { index: false, follow: true },
  };
}

const LINK_PATTERN = /(https?:\/\/[^\s,)]+|[\w.+-]+@[\w-]+\.[\w.]+)/g;

/** Turns URLs and email addresses in a line of text into links. */
function linkify(line: string): ReactNode[] {
  return line.split(LINK_PATTERN).map((part, i) => {
    if (/^https?:\/\//.test(part)) {
      return (
        <a key={i} href={part} target="_blank" rel="noopener noreferrer">
          {part.replace(/^https?:\/\//, "")}
        </a>
      );
    }
    if (/^[\w.+-]+@[\w-]+\.[\w.]+$/.test(part)) {
      return (
        <a key={i} href={`mailto:${part}`}>
          {part}
        </a>
      );
    }
    return part;
  });
}

/**
 * Renders the Impressum / privacy text from i18n: blocks separated by blank
 * lines; a block whose first line ends with ":" gets that line as heading.
 */
export default function LegalPage({
  title,
  text,
  lang,
  otherLanguageHref,
}: {
  title: string;
  text: string;
  lang: LegalLang;
  otherLanguageHref: string;
}) {
  const blocks = text.split(/\n\s*\n/);
  return (
    <main className="legal-page" lang={lang}>
      <nav className="legal-nav">
        <a href={lang === "de" ? "/" : "/en"}>← WienWasGeht</a>
        <a href={otherLanguageHref} hrefLang={lang === "de" ? "en" : "de"}>
          {lang === "de" ? "English" : "Deutsch"}
        </a>
      </nav>
      <h1>{title}</h1>
      {blocks.map((block, i) => {
        const lines = block.split("\n");
        const hasHeading = lines.length > 1 && lines[0].trim().endsWith(":");
        const body = hasHeading ? lines.slice(1) : lines;
        return (
          <section key={i}>
            {hasHeading && <h2>{lines[0].trim().replace(/:$/, "")}</h2>}
            <p>
              {body.map((line, j) => (
                <span key={j}>
                  {linkify(line)}
                  {j < body.length - 1 && <br />}
                </span>
              ))}
            </p>
          </section>
        );
      })}
    </main>
  );
}
