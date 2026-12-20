import LegalPage, { LEGAL_PATHS, legalMetadata } from "@/components/LegalPage";
import { translations } from "@/lib/i18n";

const t = translations.en;

export const metadata = legalMetadata("privacy", "en", t.privacyTitle);

export default function Page() {
  return (
    <LegalPage
      title={t.privacyTitle}
      text={t.privacyText}
      lang="en"
      otherLanguageHref={LEGAL_PATHS.privacy.de}
    />
  );
}
