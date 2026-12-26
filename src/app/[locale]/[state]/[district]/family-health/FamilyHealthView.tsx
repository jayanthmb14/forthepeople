/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Family health, from the National Family Health Survey. Four figures are
// drawn as ten people each, with the state and India beside them; what a home
// has comes after, smaller. A figure is never a judgement of a family.
// Words live in "page_family-health"; common ones in "page_facts".
"use client";

import { useTranslations } from "next-intl";
import { Baby, BookOpen, CircleUserRound, CookingPot, Droplet, HeartPulse, Hospital, House, Lightbulb, Ruler, ShieldPlus, Syringe, Toilet, TrendingUp, type LucideIcon } from "lucide-react";
import { IconChip, ModulePage, PageHeader, PictureCard, SimpleWords } from "@/components/district/ui";
import { CompareBars, Pictogram } from "@/components/district/visuals";
import { AskWhy, FactNotes, FactPair, FactStack, NextStep, PhoneFold, useAreaName, VerdictChip } from "@/components/facts/parts";
import { PageActions } from "@/components/district/page-kit";
import { useFormat, usePlaceText } from "@/i18n/client";
import { SURVEY_TOLERANCE, verdict } from "@/lib/facts/verdict";
import type { AreaKey, Comparison, FactSource } from "@/lib/facts";
import type { HomeKey, LeadKey } from "./figures";
import s from "./family.module.css";

const LEAD_ICON: Record<LeadKey, { title: LucideIcon; person: LucideIcon }> = {
  births: { title: Hospital, person: Baby },
  vaccines: { title: Syringe, person: Baby },
  short: { title: Ruler, person: Baby },
  blood: { title: Droplet, person: CircleUserRound },
};
const HOME_ICON: Record<HomeKey, LucideIcon> = { electricity: Lightbulb, toilet: Toilet, cooking: CookingPot, reading: BookOpen, insurance: ShieldPlus };

interface Props {
  locale: string;
  state: string;
  district: string;
  lead: { key: LeadKey; c: Comparison }[];
  home: { key: HomeKey; c: Comparison }[];
  /** When the families of this district were asked ("2019-20"). */
  years: string;
  /** Children too short for their age in the whole state, in this survey and the next one. */
  newer: { before: number; beforeYears: string; after: number; afterYears: string } | null;
  sheets: { area: AreaKey | null; source: FactSource }[];
  stateSheet: FactSource;
  newSheet: FactSource;
}

export default function FamilyHealthView({ locale, state, district, lead, home, years, newer, sheets, stateSheet, newSheet }: Props) {
  const t = useTranslations("page_family-health");
  const tf = useTranslations("page_facts");
  const f = useFormat();
  const areaName = useAreaName(state, district);
  const stateName = usePlaceText().state(state);
  const name = areaName(null);
  const base = `/${locale}/${state}/${district}`;

  // 99.5 is not "100 of every 100".
  const n = (v: number) => f.number(v >= 99.5 && v < 100 ? v : Math.round(v), { maximumFractionDigits: 1 });
  const of100 = (v: number) => tf("outOf100", { n: n(v) });

  const figure = (key: LeadKey) => lead.find((x) => x.key === key)?.c.here ?? [];
  const births = Math.min(...figure("births").map((h) => h.value));
  const [a, b] = figure("short");
  const answer = [
    t(births === 100 ? "answer.birthsAll" : births >= 97 ? "answer.birthsNearly" : "answer.births", { district: name, n: n(births) }),
    b ? t("answer.shortTwo", { a: areaName(a.area), x: n(a.value), b: areaName(b.area), y: n(b.value) }) : t("answer.short", { n: n(a.value) }),
    t("answer.years", { years }),
  ].join(" ");

  /** "Karnataka 35 · India 36": the same share in the state and the country. */
  const beside = (c: Comparison, withState = true) => (
    <ul className={s.beside}>
      {withState && c.state !== null && <li>{stateName}: <strong className="ftp-num">{n(c.state)}</strong></li>}
      {c.india !== null && <li>{tf("india")}: <strong className="ftp-num">{n(c.india)}</strong></li>}
    </ul>
  );

  const homes = (rows: Props["home"]) => (
    <ul className={s.home}>
      {rows.map(({ key, c }) => (
        <li key={key}>
          <IconChip icon={HOME_ICON[key]} size={36} />
          <div style={{ minWidth: 0 }}>
            <p className={s.homeName}>{t(`home.${key}`)}</p>
            <CompareBars label={t(`home.${key}`)} max={100} rows={c.here.map((h) => ({ label: areaName(h.area), value: h.value, text: n(h.value), light: false }))} />
            {beside(c)}
          </div>
        </li>
      ))}
    </ul>
  );

  const special = ({ mumbai: "mumbai", "new-delhi": "delhi" } as const)[district];
  const change = newer && verdict(newer.after, newer.before, "lower", SURVEY_TOLERANCE);

  return (
    <ModulePage>
      <PageHeader title="" description={answer} />

      <FactStack>
        <div className={s.leads}>
          {lead.map(({ key, c }) => {
            const icon = LEAD_ICON[key];
            // Without a figure for the district, the picture shows the state's.
            const rows = c.here.length > 0 ? c.here.map((h) => ({ ...h, label: h.area ? areaName(h.area) : null })) : c.state !== null ? [{ area: null, value: c.state, label: stateName, smallSample: false }] : [];
            const few = rows.some((r) => r.smallSample);
            return (
              <PictureCard key={key} icon={icon.title} title={t(`lead.${key}.title`)}>
                {c.here.length === 0 && <p className="ftp-body" style={{ margin: 0 }}>{t("noFigure", { district: name })}</p>}
                <p className={s.who}>{t(`lead.${key}.who`)}</p>
                <div className={s.areas}>
                  {rows.map((r) => {
                    const v = c.here.length > 0 && !r.smallSample && c.state !== null ? verdict(r.value, c.state, c.good, c.tolerance) : null;
                    return (
                      <div key={r.area ?? "here"}>
                        <p className={s.count}>
                          <span className={`${s.big} ftp-num`}>{r.value >= 99 && r.value < 100 ? t("almostAll") : of100(r.value)}</span>
                          {r.label && <span className="ftp-body">{r.label}</span>}
                        </p>
                        <Pictogram filled={r.value / 10} icon={icon.person} size={20} oneRow />
                        {v && <p className={s.verdict}><VerdictChip verdict={v}>{t(`verdict.${v}`, { base: stateName })}</VerdictChip></p>}
                      </div>
                    );
                  })}
                </div>
                {beside(c, c.here.length > 0)}
                {few && <p className={s.few}>{t("few")}</p>}
              </PictureCard>
            );
          })}
        </div>

        <PictureCard icon={House} title={t("home.title")}>
          <p className="ftp-body" style={{ margin: 0 }}>{t("home.intro")}</p>
          {homes(home.slice(0, 2))}
          <PhoneFold>{homes(home.slice(2))}</PhoneFold>
        </PictureCard>

        <FactPair>
          {newer && change && (
            <PictureCard icon={TrendingUp} title={t("newer.title", { state: stateName })}>
              <p className={s.verdict}><VerdictChip verdict={change}>{t(`newer.${change}`)}</VerdictChip></p>
              <PhoneFold><CompareBars
                label={t("newer.title", { state: stateName })}
                max={50}
                rows={[
                  { label: newer.beforeYears, value: newer.before, text: of100(newer.before), light: true },
                  { label: newer.afterYears, value: newer.after, text: of100(newer.after), light: false },
                ]}
              />
              <p className={s.after}>{t("newer.note")}</p></PhoneFold>
            </PictureCard>
          )}
          <SimpleWords title={t("why.title")} icon={HeartPulse} className={s.why}>{t("why.body")}</SimpleWords>
        </FactPair>

        <AskWhy base={base} questions={[t("ask.q1"), t("ask.q2"), t("ask.q3")]} who={t("ask.who")} />
        <NextStep
          base={base}
          state={state}
          district={district}
          options={[
            { topic: "health", question: t("next.q"), action: t("next.a") },
            { topic: "schemes", question: t("nextScheme.q"), action: t("nextScheme.a") },
            { topic: "citizen-corner", question: t("nextHelp.q"), action: t("nextHelp.a") },
          ]}
        />
        <FactNotes
          notes={[t("notes.survey"), t("notes.years", { years }), t("notes.vaccines"), t("notes.toilet"), t("notes.insurance"), t("notes.newer"), ...(special ? [t(`notes.${special}`)] : [])]}
          sources={[
            ...sheets.map((x) => ({ source: x.source, what: t("source.district", { place: areaName(x.area) }), when: t("when", { years }) })),
            { source: stateSheet, what: t("source.state", { state: stateName }), when: t("when", { years: "2019-21" }) },
            { source: newSheet, what: t("source.newer"), when: t("when", { years: "2023-24" }) },
          ]}
        />
        <PageActions locale={locale} district={district} moduleSlug="family-health" compare={false} shareText={answer} />
      </FactStack>
    </ModulePage>
  );
}
