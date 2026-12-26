/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The pattern is that of GroundwaterView. Its picture: one bar for each year,
// up when it was hotter than an average year of the 1960s and down when it was
// cooler, with both averages under it; then very hot days and rain, then and now. Words: "page_climate".
"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import { ArrowDown, ArrowUp, CalendarDays, CloudRain, Equal, Thermometer, type LucideIcon } from "lucide-react";
import { ModulePage, PageHeader, PictureCard, SimpleWords } from "@/components/district/ui";
import { AskWhy, FactNotes, FactStack, NextStep } from "@/components/facts/parts";
import { PageActions } from "@/components/district/page-kit";
import { useDistrictName, useFormat } from "@/i18n/client";
import type { ClimateYear, FactSource, ThenNow } from "@/lib/facts";
import s from "./climate.module.css";

type Way = "more" | "less" | "same";

const WAY_ICON: Record<Way, LucideIcon> = { more: ArrowUp, less: ArrowDown, same: Equal };
const tenth = (n: number) => Math.round(n * 10) / 10;

/** Up to 0.3 degrees is less than one year differs from the next. */
const heatWay = (x: ThenNow): Way => (Math.abs(tenth(x.now - x.then)) <= 0.3 ? "same" : x.now > x.then ? "more" : "less");
/** Under 5 in 100 is hardly a change (the tolerance of src/lib/facts); a few days are none either. */
const shareWay = (x: ThenNow, atLeast = 0): Way => {
  const d = x.now - x.then;
  return Math.abs(d) < Math.max(x.then * 0.05, atLeast) ? "same" : d > 0 ? "more" : "less";
};

// The same scale in every district, so a small change looks small.
const TOP = 2.25;
const BOTTOM = -1.5;
const at = (v: number) => `${((TOP - Math.min(TOP, Math.max(BOTTOM, v))) / (TOP - BOTTOM)) * 100}%`;
const TICKS = [2, 1, 0, -1];
const YEAR_MARKS = [1960, 1980, 2000, 2020];

function YearBars({ years, base, label }: { years: ClimateYear[]; base: number; label: string }) {
  const first = years[0].y;
  return (
    <div role="img" aria-label={label} className={s.chart}>
      <div className={s.plot}>
        {TICKS.map((v) => (
          <span key={v} className={v === 0 ? s.zero : s.line} style={{ top: at(v) }}>
            <span className={s.tick}>{v === 0 ? "0" : `${v > 0 ? "+" : "−"}${Math.abs(v)}°`}</span>
          </span>
        ))}
        <div className={s.bars}>
          {years.map((x) => {
            const d = x.mean - base;
            const hot = d >= 0;
            return (
              <span key={x.y} className={`${s.year}${hot ? "" : " ftp-hue-sky"}`}>
                <span className={s.bar} data-strong={Math.abs(d) >= 1 || undefined} data-hot={hot || undefined} style={hot ? { top: at(d), bottom: `calc(100% - ${at(0)})` } : { top: at(0), bottom: `calc(100% - ${at(d)})` }} />
              </span>
            );
          })}
        </div>
      </div>
      <div className={s.marks}>
        {YEAR_MARKS.map((y) => <span key={y} style={{ left: `${((y - first + 0.5) / years.length) * 100}%` }}>{y}</span>)}
      </div>
    </div>
  );
}

/** One dot for each day. */
function Days({ n }: { n: number }) {
  return <div aria-hidden className={s.days}>{Array.from({ length: n }, (_, i) => <span key={i} />)}</div>;
}

/** A glass of rain, filled against the fuller of the two. */
function Glass({ value, top }: { value: number; top: number }) {
  return <div aria-hidden className={s.glass}><span style={{ height: `${(value / top) * 92}%` }} /></div>;
}

/** The two averages side by side. */
function Sides({ x, text, picture }: { x: ThenNow; text: (n: number) => string; picture?: (n: number) => React.ReactNode }) {
  const t = useTranslations("page_climate");
  return (
    <div className={s.pair}>
      {(["then", "now"] as const).map((k) => (
        <div key={k} className={s.side} data-now={k === "now" || undefined}>
          <p className={s.when}>{t(k)}</p>
          <p className={`${s.big} ftp-num`}>{text(x[k])}</p>
          {picture?.(x[k])}
        </div>
      ))}
    </div>
  );
}

/** The two averages, then what changed: an arrow and words. */
function ThenNowCard({ icon, title, hue, x, text, picture, way, verdict, children }: { icon: LucideIcon; title: string; hue?: string; x: ThenNow; text: (n: number) => string; picture?: (n: number) => React.ReactNode; way: Way; verdict: string; children: React.ReactNode }) {
  const Icon = WAY_ICON[way];
  return (
    <PictureCard icon={icon} title={title} className={hue}>
      <Sides x={x} text={text} picture={picture} />
      <p className={s.verdict}>
        <Icon size={20} aria-hidden />
        <strong>{verdict}</strong>
      </p>
      <p className={s.small}>{children}</p>
    </PictureCard>
  );
}

function YearTable({ years }: { years: ClimateYear[] }) {
  const t = useTranslations("page_climate");
  const f = useFormat();
  return (
    <details className="ftp-fold">
      <summary>{t("table.open")}</summary>
      <div className="ftp-fold-body">
        <table className={s.table}>
          <thead>
            <tr>
              <th scope="col">{t("table.year")}</th>
              <th scope="col">{t("table.mean")}</th>
              <th scope="col">{t("table.hot")}</th>
              <th scope="col">{t("table.rain")}</th>
            </tr>
          </thead>
          <tbody>
            {[...years].reverse().map((x) => (
              <tr key={x.y}>
                <th scope="row">{x.y}</th>
                <td>{f.number(x.mean, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</td>
                <td>{x.hot}</td>
                <td>{f.number(Math.round(x.rain))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

export default function ClimateView({ locale, state, district, years, change: all, source }: { locale: string; state: string; district: string; years: ClimateYear[]; change: Record<"mean" | "hot" | "rain", ThenNow> | null; source: FactSource }) {
  const t = useTranslations("page_climate");
  const f = useFormat();
  const name = useDistrictName(state, district);
  const base = `/${locale}/${state}/${district}`;
  const one = (n: number) => f.number(n, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  if (!all) {
    return (
      <ModulePage>
        <PageHeader title="" description={t("answer.none", { district: name })} />
      </ModulePage>
    );
  }

  const { mean: heat, hot } = all;
  const whole = (x: ThenNow): ThenNow => ({ then: Math.round(x.then), now: Math.round(x.now) });
  const [days, rain] = [whole(hot), whole(all.rain)];
  const change = one(Math.abs(tenth(heat.now - heat.then)));
  const [heatIs, daysAre, rainIs] = [heatWay(heat), shareWay(hot, 3), shareWay(rain)];
  const answer = [t(`answer.${heatIs}`, { district: name, n: change }), ...(daysAre === "more" ? [t("answer.days", { then: days.then, now: days.now })] : [])].join(" ");

  const byHeat = [...years].sort((a, b) => b.mean - a.mean);
  const hottest = byHeat.filter((x) => tenth(x.mean) === tenth(byHeat[0].mean)).map((x) => x.y).sort();
  const recent = byHeat.slice(0, 10).filter((x) => x.y >= 2016).length;
  const facts = [
    t("chart.hottest", { years: new Intl.ListFormat(f.intl, { type: "conjunction" }).format(hottest.map(String)), count: hottest.length, n: one(byHeat[0].mean) }),
    t("chart.recent", { n: recent }),
  ];

  return (
    <ModulePage>
      <PageHeader title="" description={answer} />

      <FactStack>
        <PictureCard icon={Thermometer} title={t("chart.title")}>
          <p className={s.key}>
            <span><span aria-hidden className={s.keyHot}><ArrowUp size={16} /></span>{t("chart.up")}</span>
            <span><span aria-hidden className={`${s.keyCool} ftp-hue-sky`}><ArrowDown size={16} /></span>{t("chart.down")}</span>
          </p>
          <YearBars years={years} base={heat.then} label={`${t("chart.label", { first: years[0].y, last: years[years.length - 1].y })} ${facts.join(" ")}`} />
          <p className={s.zeroText}>{t("chart.zero")}</p>
          <div className={s.averages}><Sides x={heat} text={(n) => t("heat.n", { n: one(n) })} /></div>
          <p className={s.small}>{t("heat.explain")}</p>
          <ul className={s.facts}>{facts.map((x) => <li key={x}>{x}</li>)}</ul>
          <p className={s.small}>
            {t("chart.model", { district: name })} <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer" className={s.credit}>{t("chart.credit")}</a>
            {" ("}<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer" className={s.credit}>CC BY 4.0</a>)
          </p>
          <YearTable years={years} />
        </PictureCard>

        <div className={s.cards}>
          <ThenNowCard icon={CalendarDays} title={t("days.title")} hue="ftp-hue-orange" x={days} text={(n) => t("days.n", { n })} picture={(n) => <Days n={n} />} way={daysAre} verdict={t(`days.${daysAre}`, { n: Math.abs(days.now - days.then) })}>
            {t("days.explain")}{daysAre === "less" && ` ${t("days.care")}`}
          </ThenNowCard>
          <ThenNowCard icon={CloudRain} title={t("rain.title")} hue="ftp-hue-sky" x={rain} text={(n) => t("rain.n", { n: f.number(n) })} picture={(n) => <Glass value={n} top={Math.max(rain.then, rain.now)} />} way={rainIs} verdict={t(`rain.${rainIs}`, { n: f.number(Math.abs(rain.now - rain.then)) })}>{t("rain.explain")}</ThenNowCard>
        </div>

        <SimpleWords title={t("why.title")}>{t("why.body")}</SimpleWords>
        <AskWhy base={base} questions={[t("ask.q1"), t("ask.q2"), t("ask.q3")]} who={t("ask.who")} />
        <NextStep
          base={base}
          state={state}
          district={district}
          options={[
            { topic: "trees", question: t("next.q"), action: t("next.a") },
            { topic: "groundwater", question: t("nextWater.q"), action: t("nextWater.a") },
            { topic: "weather", question: t("nextSky.q"), action: t("nextSky.a") },
          ]}
        />
        <FactNotes
          notes={[t("notes.model"), t("notes.place"), t("notes.swing"), t("notes.round"), t("notes.old"), t("notes.why")]}
          sources={[{ source, what: t("source"), when: t("when") }]}
          checked={t("checked")}
        />
        <PageActions locale={locale} district={district} moduleSlug="climate" compare={false} shareText={answer} />
      </FactStack>
    </ModulePage>
  );
}
