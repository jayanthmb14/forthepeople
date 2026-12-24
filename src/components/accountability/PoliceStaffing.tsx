/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// PoliceStaffing: "Police posts: filled or empty?" on the police page. One
// sentence, then one row per role, most posts first. Same data as the exams
// module (its `staffing` array, rows for module "police"). Renders nothing
// while loading or when there are no rows, so the page never shows a fake zero.
"use client";

import { useTranslations } from "next-intl";
import { useDistrictData } from "@/hooks/useDistrictData";
import { useFormat } from "@/i18n/client";
import { AsOfText, Section, useShowAll } from "@/components/district/ui";
import { Row, Rows } from "@/components/services-2/rows";

interface StaffingRecord {
  id: string;
  module: string;
  department: string;
  roleName: string;
  sanctionedPosts: number;
  workingStrength: number;
  vacantPosts: number;
  asOfDate: string;
  sourceUrl: string | null;
}

export default function PoliceStaffing({ district, state }: { district: string; state: string }) {
  const t = useTranslations("page_police");
  const f = useFormat();
  const { data } = useDistrictData<{ staffing?: StaffingRecord[] }>("exams", district, state);
  const rows = (data?.data?.staffing ?? [])
    .filter((s) => s.module === "police" && s.sanctionedPosts > 0)
    .sort((a, b) => b.sanctionedPosts - a.sanctionedPosts);
  const list = useShowAll(rows);
  if (rows.length === 0) return null;

  const sanctioned = rows.reduce((s, r) => s + r.sanctionedPosts, 0);
  const working = rows.reduce((s, r) => s + r.workingStrength, 0);
  const asOf = rows.map((r) => r.asOfDate).sort().reverse()[0];
  const sourceUrl = rows.find((r) => r.sourceUrl)?.sourceUrl ?? null;

  return (
    <Section title={t("staffTitle")}>
      <p className="ftp-body ftp-prose" style={{ marginBottom: 12 }}>
        {t("staffExplain", { working: f.number(working), sanctioned: f.number(sanctioned), vacant: f.number(Math.max(0, sanctioned - working)) })}
      </p>
      <Rows label={t("staffTitle")}>
        {list.rows.map((r) => (
          <Row key={r.id} title={r.roleName} titleLang="en" aside={t("staffRole", { working: f.number(r.workingStrength), sanctioned: f.number(r.sanctionedPosts) })} />
        ))}
      </Rows>
      {list.button}
      <p className="ftp-source" style={{ marginTop: 8 }}>
        <AsOfText asOf={asOf} />
        {sourceUrl && <> · <a className="ftp-source" href={sourceUrl} target="_blank" rel="noopener noreferrer">{t("staffSource")}</a></>}
      </p>
    </Section>
  );
}
