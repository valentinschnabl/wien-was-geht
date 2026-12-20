import LegalPage, { LEGAL_PATHS, legalMetadata } from "@/components/LegalPage";
import { translations } from "@/lib/i18n";

const t = translations.de;

export const metadata = legalMetadata("imprint", "de", t.imprintTitle);

export default function Page() {
  return (
    <LegalPage
      title={t.imprintTitle}
      text={t.imprintText}
      lang="de"
      otherLanguageHref={LEGAL_PATHS.imprint.en}
    />
  );
}
