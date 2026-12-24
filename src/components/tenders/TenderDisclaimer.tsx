/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The legal notice of the tender pages: closed, at the end of the page. The
// legal text itself is English only (its official version); the page with
// the clauses for a state is linked inside.
"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";

const LINK = { color: "var(--ftp-brand)", textDecoration: "underline" } as const;
const TAKEDOWN_MAIL = "mailto:support@forthepeople.in?subject=Takedown%20Request%3A%20Tenders%20module";
const GODL_URL = "https://data.gov.in/sites/default/files/Gazette_Notification_OGDL.pdf";
const s = (c: React.ReactNode) => <strong>{c}</strong>;

export default function TenderDisclaimer({ href }: { href: string }) {
  const t = useTranslations("page_tenders");
  const locale = useLocale();
  return (
    <details className="ftp-fold" style={{ marginTop: 16 }}>
      <summary>{t("disclaimer.heading")}</summary>
      <div className="ftp-body" style={{ maxWidth: "72ch" }}>
        {locale !== "en" && <p style={{ marginBottom: 12 }}>{t("disclaimer.englishOnly")}</p>}
        <ol style={{ paddingInlineStart: 24, margin: 0, listStyle: "decimal", display: "grid", gap: 8 }} lang="en">
          {["c1", "c2", "c3", "c4", "c5"].map((k) => (
            <li key={k}>{t.rich(`disclaimer.${k}`, { s })}</li>
          ))}
          <li>{t.rich("disclaimer.c6", { s, mail: (c) => <a href={TAKEDOWN_MAIL} style={LINK}>{c}</a> })}</li>
          <li>{t.rich("disclaimer.c7", { s, godl: (c) => <a href={GODL_URL} target="_blank" rel="noopener noreferrer" style={LINK}>{c}</a> })}</li>
        </ol>
        <p style={{ marginTop: 12 }}>
          <Link href={href} style={LINK}>{t("disclaimer.fullLink")}</Link>
        </p>
      </div>
    </details>
  );
}
