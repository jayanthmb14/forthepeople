/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Three cards: doing better, about the same, needs attention. Each row is a
// link to the topic that explains the figure. The verdict is always an icon
// and words. No total and no rank, and the page says why.
// Words: page_scorecard; common ones in page_facts.
"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { BookOpen, ChevronRight, CircleCheck, CookingPot, Droplets, Equal, HeartPulse, Ruler, Scale, Toilet, TreePine, TrendingDown, Wallet, type LucideIcon } from "lucide-react";
import { Chips, IconChip, ModulePage, PageHeader, PictureCard, SimpleWords } from "@/components/district/ui";
import { AskWhy, FactNotes, FactStack, NextStep, VerdictChip, useAreaName } from "@/components/facts/parts";
import { PageActions } from "@/components/district/page-kit";
import { useFormat, usePlaceText } from "@/i18n/client";
import { hueClass } from "@/lib/design/hues";
import { topicHref } from "@/lib/topics";
import type { FactSource } from "@/lib/facts";
import type { MeasureKey, ScoreRow, ScoreSheet, ScoreSourceKey } from "@/lib/facts/scorecard";
import type { Verdict } from "@/lib/facts/verdict";
import s from "./scorecard.module.css";

const ICON: Record<MeasureKey, LucideIcon> = { short: Ruler, blood: HeartPulse, toilet: Toilet, cooking: CookingPot, reading: BookOpen, water: Droplets, trees: TreePine, income: Wallet };
const GROUP_ICON: Record<Verdict, LucideIcon> = { better: CircleCheck, same: Equal, behind: TrendingDown };
const GROUPS: Verdict[] = ["better", "same", "behind"];

export default function ScorecardView({ locale, state, district, sheets, sources }: { locale: string; state: string; district: string; sheets: ScoreSheet[]; sources: { key: ScoreSourceKey; source: FactSource; year: string }[] }) {
  const t = useTranslations("page_scorecard");
  const tf = useTranslations("page_facts");
  const f = useFormat();
  const areaName = useAreaName(state, district);
  const stateName = usePlaceText().state(state);
  const base = `/${locale}/${state}/${district}`;
  const [open, setOpen] = useState(0);
  const { area, rows } = sheets[open];
  const place = areaName(area);

  // Beside "24 of 100" the state's figure is just the number. 99.5 stays 99.5: it is not everybody.
  const short = (key: MeasureKey, v: number) => (key === "income" ? `₹${f.number(Math.round(v / 12 / 100) * 100)}` : f.number(v < 100 && v >= 99.5 ? Math.floor(v * 10) / 10 : Math.round(v)));
  const show = (key: MeasureKey, v: number) => (t(key === "income" ? "month" : key === "water" ? "litres" : "of", { n: short(key, v) }));
  const group = (g: Verdict) => rows.filter((r) => r.group === g);
  const list = (g: Verdict) => new Intl.ListFormat(f.intl, { type: "conjunction" }).format(group(g).map((r) => t(`short.${r.key}`)));
  // The rows without a state figure are set beside India; the sentence speaks of the state.
  const answer = GROUPS.filter((g) => group(g).length > 0).map((g) => t(`answer.${g}`, { place, state: stateName, list: list(g) })).join(" ");

  const behind = group("behind").slice(0, 2);
  const questions = [...behind.map((r) => t(`ask.${r.key}`)), ...(behind.length < 2 ? [t("ask.better")] : []), t("ask.plan", { place })];
  const special = ({ mumbai: "mumbai", "new-delhi": "delhi", kolkata: "kolkata" } as const)[district];

  const row = (r: ScoreRow) => (
    <li key={r.key}>
      <Link href={topicHref(base, r.topic)} className={`ftp-card-link ${hueClass(r.topic)} ${s.row}`}>
        <IconChip icon={ICON[r.key]} size={44} />
        <span className={s.words}>
          <span className={s.name}>{t(`name.${r.key}`)}</span>
          <span className={`${s.value} ftp-num`}>{show(r.key, r.value)}</span>
          <span className={s.small}>{t(r.good === "lower" ? "less" : "more")} · {r.both ? t("both", { year: r.year }) : r.year}</span>
          {r.state && <VerdictChip verdict={r.state.verdict}>{t(`verdict.${r.state.verdict}`, { base: stateName, n: short(r.key, r.state.value) })}</VerdictChip>}
          {r.india && <VerdictChip verdict={r.india.verdict}>{t(`verdict.${r.india.verdict}`, { base: tf("india"), n: short(r.key, r.india.value) })}</VerdictChip>}
        </span>
        <ChevronRight size={20} aria-hidden className={s.arrow} />
      </Link>
    </li>
  );

  return (
    <ModulePage>
      <PageHeader title="" description={answer} />

      <FactStack>
        {sheets.length > 1 && (
          <Chips label={t("choose")} value={String(open)} onChange={(v) => setOpen(Number(v))} items={sheets.map((x, i) => ({ value: String(i), label: areaName(x.area) }))} />
        )}

        {GROUPS.filter((g) => group(g).length > 0).map((g) => (
          <PictureCard key={g} icon={GROUP_ICON[g]} title={t(`group.${g}`)} className={s[g]}>
            <ul className={s.rows}>{group(g).map((r) => row(r))}</ul>
          </PictureCard>
        ))}

        <SimpleWords title={t("why.title")} icon={Scale}>{t("why.body")}</SimpleWords>
        <AskWhy base={base} questions={questions} who={t("ask.who")} />
        <NextStep
          base={base}
          state={state}
          district={district}
          options={[
            { topic: "quiz", question: t("next.q", { place: areaName(null) }), action: t("next.a") },
            { topic: "family-health", question: t("nextFamily.q"), action: t("nextFamily.a") },
          ]}
        />
        <FactNotes
          notes={[t("notes.sort", { state: stateName }), t("notes.near"), t("notes.survey"), t("notes.old"), ...(rows.some((r) => r.key === "income") ? [t("notes.income")] : []), ...(special ? [t(`notes.${special}`)] : [])]}
          sources={sources.map((x) => ({ source: x.source, what: t(`source.${x.key}`), when: x.year }))}
        />
        <PageActions locale={locale} district={district} moduleSlug="scorecard" compare={false} shareText={answer} />
      </FactStack>
    </ModulePage>
  );
}
