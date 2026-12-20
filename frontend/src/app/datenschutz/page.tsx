import LegalPage, { LEGAL_PATHS, legalMetadata } from "@/components/LegalPage";
import { translations } from "@/lib/i18n";

const t = translations.de;

export const metadata = legalMetadata("privacy", "de", t.privacyTitle);

export default function Page() {
  return (
    <LegalPage
      title={t.privacyTitle}
      text={t.privacyText}
      lang="de"
      otherLanguageHref={LEGAL_PATHS.privacy.en}
    />
  );
}
