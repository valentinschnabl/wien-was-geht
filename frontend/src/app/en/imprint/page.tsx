import LegalPage, { LEGAL_PATHS, legalMetadata } from "@/components/LegalPage";
import { translations } from "@/lib/i18n";

const t = translations.en;

export const metadata = legalMetadata("imprint", "en", t.imprintTitle);

export default function Page() {
  return (
    <LegalPage
      title={t.imprintTitle}
      text={t.imprintText}
      lang="en"
      otherLanguageHref={LEGAL_PATHS.imprint.de}
    />
  );
}
