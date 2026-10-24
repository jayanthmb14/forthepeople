/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// "Where these tenders come from": the source portals behind a district's
// tender list and, when only central-government bodies are covered, an honest
// line that state and city tenders are not here (Oct 2026: Mysuru, Mandya and
// Bengaluru Urban get tenders only from central portals and institution
// pages; Karnataka's own portal cannot be read). The list comes from
// tenderSourcesFor() in src/lib/constants/tender-portals.ts, the same data
// the collector reads. Words come from "page_tenders" (sources.*).
"use client";

import { useTranslations } from "next-intl";
import { ExternalLink } from "lucide-react";
import { Card, Section } from "@/components/district/ui";
import { tenderCoverageFor, tenderSourcesFor } from "@/lib/constants/tender-portals";

interface Props {
  stateSlug: string;
  /** Already in the reader's language. */
  stateName: string;
  districtSlug: string;
  districtName: string;
}

export default function TenderSources({ stateSlug, stateName, districtSlug, districtName }: Props) {
  const t = useTranslations("page_tenders");
  const sources = tenderSourcesFor(stateSlug, districtSlug);
  const coverage = tenderCoverageFor(stateSlug, districtSlug);
  if (sources.length === 0) return null;

  return (
    <Section title={t("sources.title")}>
      <Card padding={16}>
        <p className="ftp-body" style={{ margin: 0, color: "var(--ftp-text-2)" }}>
          {coverage === "full" ? t("sources.full", { district: districtName }) : t("sources.central", { district: districtName, state: stateName })}
        </p>
        <ul style={{ listStyle: "none", margin: "12px 0 0", padding: 0, display: "flex", flexDirection: "column", gap: 4 }}>
          {sources.map((s) => (
            <li key={s.host}>
              <a
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${t("sources.open")}: ${s.name}`}
                style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 44, color: "var(--ftp-text)", textDecoration: "none", fontSize: 13 }}
              >
                <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: "var(--ftp-radius-pill)", background: "var(--hue-tint)", color: "var(--hue-deep)", whiteSpace: "nowrap" }}>
                  {t(`sources.kind.${s.kind}`)}
                </span>
                <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{s.name}</span>
                <ExternalLink size={14} aria-hidden style={{ color: "var(--hue)", flexShrink: 0 }} />
              </a>
            </li>
          ))}
        </ul>
      </Card>
    </Section>
  );
}
