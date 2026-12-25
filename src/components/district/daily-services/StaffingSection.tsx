/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// "Are the posts filled?" on the Hospitals & health and Schools pages: one
// sentence with a ring of the filled share, then one row per role, the emptiest first.
//
// The rows come from the `staffing` part of the "exams" response. Nothing is
// drawn while loading or without rows: a page never shows a made-up zero.
// Role and department names are data and stay as published.
"use client";

import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { Presentation, School, Stethoscope, Syringe, UserRound, type LucideIcon } from "lucide-react";
import { useFormat } from "@/i18n/client";
import { AsOfText, Card, IconChip, Section, SourcePill, useShowAll } from "@/components/district/ui";
import { Ring } from "@/components/district/visuals";
import { Pair } from "@/components/services-1/pictures";
import { Row, Rows } from "@/components/services-2/rows";
import { apiQuery } from "@/lib/api-client";
import { staffing, type StaffingRecord } from "@/lib/page-queries";

/** The picture of a role, from its published name. */
function roleIcon(role: string): LucideIcon {
  if (/nurse|midwife|anm\b/i.test(role)) return Syringe;
  if (/doctor|medical|surgeon|physician|specialist|health/i.test(role)) return Stethoscope;
  if (/head|principal/i.test(role)) return School;
  if (/teacher|lecturer/i.test(role)) return Presentation;
  return UserRound;
}

export default function StaffingSection({ module, district, state }: { module: "health" | "schools"; district: string; state: string }) {
  const t = useTranslations("page_staffing");
  const f = useFormat();
  const { data } = useQuery(apiQuery(staffing(module, state, district)));
  const filled = (r: StaffingRecord) => r.workingStrength / r.sanctionedPosts;
  const rows = [...(data ?? [])].sort((a, b) => filled(a) - filled(b));
  const list = useShowAll(rows, 8);
  if (rows.length === 0) return null;

  const sanctioned = rows.reduce((n, r) => n + r.sanctionedPosts, 0);
  const working = rows.reduce((n, r) => n + r.workingStrength, 0);
  const sourceUrl = rows.find((r) => r.sourceUrl)?.sourceUrl ?? null;

  return (
    <Section title={t(`${module}.title`)}>
      <Card style={{ marginBottom: 12 }}>
        <Pair picture={sanctioned > 0 && <Ring pct={(working / sanctioned) * 100} label={t("ring")} />}>
          <p className="ftp-body ftp-prose">
            {t.rich(`${module}.simple`, { sanctioned: f.number(sanctioned), working: f.number(working), b: (c) => <strong>{c}</strong> })}
          </p>
          <p className="ftp-source" style={{ marginTop: 8 }}>
            <AsOfText asOf={rows[0].asOfDate} />
            {sourceUrl && <> · <SourcePill label={t("official")} href={sourceUrl} /></>}
          </p>
        </Pair>
      </Card>
      <Rows label={t(`${module}.title`)}>
        {list.rows.map((r) => (
          <Row
            key={r.id}
            media={<IconChip icon={roleIcon(r.roleName)} size={36} />}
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
