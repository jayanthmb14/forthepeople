/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// "Are the posts filled?" on the Hospitals & health and Schools pages: one
// sentence, then one row per role, the emptiest first.
//
// The rows come from the `staffing` part of the "exams" response. Nothing is
// drawn while loading or without rows: a page never shows a made-up zero.
// Role and department names are data and stay as published.
"use client";

import { useTranslations } from "next-intl";
import { useDistrictData } from "@/hooks/useDistrictData";
import { useFormat } from "@/i18n/client";
import { AsOfText, Section, SourcePill, useShowAll } from "@/components/district/ui";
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

export default function StaffingSection({ module, district, state }: { module: "health" | "schools"; district: string; state: string }) {
  const t = useTranslations("page_staffing");
  const f = useFormat();
  const { data } = useDistrictData<{ staffing: StaffingRecord[] }>("exams", district, state);
  const filled = (r: StaffingRecord) => r.workingStrength / r.sanctionedPosts;
  const rows = (data?.data?.staffing ?? []).filter((r) => r.module === module && r.sanctionedPosts > 0).sort((a, b) => filled(a) - filled(b));
  const list = useShowAll(rows, 8);
  if (rows.length === 0) return null;

  const sanctioned = rows.reduce((n, r) => n + r.sanctionedPosts, 0);
  const working = rows.reduce((n, r) => n + r.workingStrength, 0);
  const sourceUrl = rows.find((r) => r.sourceUrl)?.sourceUrl ?? null;

  return (
    <Section title={t(`${module}.title`)}>
      <p className="ftp-body ftp-prose" style={{ marginBottom: 12 }}>
        {t.rich(`${module}.simple`, { sanctioned: f.number(sanctioned), working: f.number(working), b: (c) => <strong>{c}</strong> })}{" "}
        <AsOfText asOf={rows[0].asOfDate} />
        {sourceUrl && <> · <SourcePill label={t("official")} href={sourceUrl} /></>}
      </p>
      <Rows label={t(`${module}.title`)}>
        {list.rows.map((r) => (
          <Row
            key={r.id}
            title={r.roleName}
            sub={r.department}
            aside={t("row", { working: f.number(r.workingStrength), sanctioned: f.number(r.sanctionedPosts), vacant: f.number(r.vacantPosts) })}
          />
        ))}
      </Rows>
      {list.button}
    </Section>
  );
}
