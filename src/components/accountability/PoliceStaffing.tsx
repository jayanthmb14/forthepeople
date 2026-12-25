/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// PoliceStaffing: "Police posts: filled or empty?" on the police page. A ring
// with the share that is filled and one sentence, then one bar per role, most posts first. Same data as the exams
// module (its `staffing` array, rows for module "police"). Renders nothing
// while loading or when there are no rows, so the page never shows a fake zero.
"use client";

import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { useFormat } from "@/i18n/client";
import { AsOfText, Card, Section, useShowAll } from "@/components/district/ui";
import { Ring } from "@/components/district/visuals";
import { GlyphBarList } from "@/components/graphics/GlyphBarList";
import { apiQuery } from "@/lib/api-client";
import { staffing } from "@/lib/page-queries";

export default function PoliceStaffing({ district, state }: { district: string; state: string }) {
  const t = useTranslations("page_police");
  const f = useFormat();
  const { data } = useQuery(apiQuery(staffing("police", state, district)));
  const rows = [...(data ?? [])].sort((a, b) => b.sanctionedPosts - a.sanctionedPosts);
  const list = useShowAll(rows);
  if (rows.length === 0) return null;

  const sanctioned = rows.reduce((s, r) => s + r.sanctionedPosts, 0);
  const working = rows.reduce((s, r) => s + r.workingStrength, 0);
  const asOf = rows.map((r) => r.asOfDate).sort().reverse()[0];
  const sourceUrl = rows.find((r) => r.sourceUrl)?.sourceUrl ?? null;

  return (
    <Section title={t("staffTitle")}>
      <Card style={{ marginBottom: 12 }}>
        <Ring
          beside
          size={88}
          pct={sanctioned > 0 ? (working / sanctioned) * 100 : 0}
          label={t("staffExplain", { working: f.number(working), sanctioned: f.number(sanctioned), vacant: f.number(Math.max(0, sanctioned - working)) })}
        />
      </Card>
      <Card>
        <GlyphBarList
          ariaLabel={t("staffTitle")}
          outOf={100}
          rows={list.rows.map((r) => ({
            key: r.id,
            label: r.roleName,
            labelLang: "en",
            value: (r.workingStrength / r.sanctionedPosts) * 100,
            display: t("staffRole", { working: f.number(r.workingStrength), sanctioned: f.number(r.sanctionedPosts) }),
          }))}
        />
      </Card>
      {list.button}
      <p className="ftp-source" style={{ marginTop: 8 }}>
        <AsOfText asOf={asOf} />
        {sourceUrl && <> · <a className="ftp-source" href={sourceUrl} target="_blank" rel="noopener noreferrer">{t("staffSource")}</a></>}
      </p>
    </Section>
  );
}
