/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Notes on the census data: a closed list at the end of the People page.
// Headings are in the page language. The legal text
// (page_population.disclosure.bodies) exists in English only, so hi and kn
// fall back to it; `englishNote` says that English is official.
"use client";

import { useLocale, useTranslations } from "next-intl";

const NOTES = ["about", "caste", "childSexRatio", "dataCurrency", "electionMode", "methodology", "religion"] as const;

export default function DemographicDisclaimer({
  source,
  electionModeActive = false,
}: {
  /** The first line: publisher, licence, dates. */
  source?: React.ReactNode;
  /** Adds the Election Mode note (docs/LEGAL-COMPLIANCE.md). */
  electionModeActive?: boolean;
}) {
  const t = useTranslations("page_population.disclosure");
  const locale = useLocale();
  return (
    <details className="ftp-fold ftp-card" style={{ marginTop: 32, padding: "0 16px" }}>
      <summary>{t("toggle")}</summary>
      <div className="ftp-body ftp-prose" style={{ display: "grid", gap: 16, paddingBottom: 16 }}>
        {source}
        {locale !== "en" && <p>{t("englishNote")}</p>}
        {NOTES.filter((key) => key !== "electionMode" || electionModeActive).map((key) => (
          <section key={key}>
            <h3 className="ftp-body" style={{ fontWeight: 600 }}>{t(`titles.${key}`)}</h3>
            <p lang="en">{t(`bodies.${key}`)}</p>
          </section>
        ))}
      </div>
    </details>
  );
}
