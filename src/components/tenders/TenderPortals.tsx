/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The official portals where a district's tenders are published, as links.
// With `covered`, also what our list holds and what it leaves out. The
// portals come from src/lib/constants/tender-portals.ts.
"use client";

import { useTranslations } from "next-intl";
import { CardGrid, Section } from "@/components/district/ui";
import { CARD_COLS, LinkCard } from "@/components/services-2/cards";
import { tenderCoverageFor, tenderSourcesFor } from "@/lib/constants/tender-portals";
import { portalIcon } from "./icons";

export default function TenderPortals({ stateSlug, stateName, districtSlug, districtName, covered }: { stateSlug: string; stateName: string; districtSlug: string; districtName: string; covered?: boolean }) {
  const t = useTranslations("page_tenders");
  const sources = tenderSourcesFor(stateSlug, districtSlug);
  if (sources.length === 0) return null;
  return (
    <Section title={t("portals.title")}>
      {covered && <p className="ftp-body" style={{ margin: "0 0 12px", maxWidth: "72ch" }}>
        {tenderCoverageFor(stateSlug, districtSlug) === "full"
          ? t("portals.full", { district: districtName })
          : t("portals.central", { district: districtName, state: stateName })}
      </p>}
      <CardGrid cols={CARD_COLS}>
        {sources.map((s) => (
          <LinkCard key={s.host} icon={portalIcon(s)} href={s.url} title={s.name} titleLang="en" sub={t(`portals.kind.${s.kind}`)} hint={t("portals.open")} />
        ))}
      </CardGrid>
    </Section>
  );
}
