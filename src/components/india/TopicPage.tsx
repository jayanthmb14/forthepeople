/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * One India topic, in the order of docs/DESIGN-SYSTEM.md v7 §3: header card,
 * the main figure in simple words, up to four key figures, pictures, the other
 * figures and how we know this. The other topics of the group are in the bar.
 * What is shown is decided in src/lib/india/topics.ts; this file only writes it.
 */

import Link from "next/link";
import { ArrowLeft, ChartColumn, MapPin, Target, Zap } from "lucide-react";
import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import SectionTabs from "@/components/common/SectionTabs";
import { hueClass } from "@/lib/design/hues";
import { comparedFigures } from "@/lib/india/compares";
import { CONSTITUTION_STEPS } from "@/lib/india/constitution";
import { isStandingFact, oldFigureYear } from "@/lib/india/figure-dates";
import { GOAL_PAIRS, goalProgress } from "@/lib/india/goals";
import { getSeries, getStates } from "@/lib/india/indicators";
import { INDIA_MODULES, type IndiaModuleDef } from "@/lib/india/india-modules";
import { INDIA_SOURCES } from "@/lib/india/india-sources";
import { getModulesForSuperCategory, getSuperCategoryBySlug } from "@/lib/india/india-super-categories";
import { figuresOf, headlineOf, listTopics, mixRest, periodOf, topicFigures, yearOf, type Figure } from "@/lib/india/topics";
import TopicActions from "./TopicActions";
import { onlyRepeats, sourceText, whenText } from "./figure-text";
import { fmtDate, fmtDecimal, formatIndicatorText } from "./format";
import { ARTICLE_ICON, metricIcon, PART_HUE, PART_ICON } from "./icons";
import { indiaPage } from "./page-text";
import { Answer, BarTable, Chip, FactChip, Fold, GoalRing, IndiaSection, KeyFigures, PageCard, PictureBox, RowList } from "./parts";
import s from "./india.module.css";

/** Rows shown before "Show all N". */
const FIRST_ROWS = 6;
const CONSTITUTION_SOURCE = { name: "ConstitutionofIndia.net", url: "https://www.constitutionofindia.net/" };
const TIGER_REPORT = "https://ntca.gov.in/Status-of-Tigers-2022.pdf";

/** The Constitution page's own text (page_india-module "constitution.*"). */
const CONSTITUTION = {
  articles: ["14", "19", "21", "32", "370"],
} as const;

const outside = (href: string) =>
  function OutsideLink(chunks: ReactNode) {
    return href ? <a className={s.link} href={href} target="_blank" rel="noopener noreferrer">{chunks}</a> : <>{chunks}</>;
  };

export default async function TopicPage({ locale, module: mod }: { locale: string; module: IndiaModuleDef }) {
  const [page, ti, tStates, tk, series, breakdown] = await Promise.all([
    indiaPage(locale),
    getTranslations({ locale, namespace: "india" }),
    getTranslations({ locale, namespace: "states" }),
    getTranslations({ locale, namespace: "kit" }),
    getSeries(mod.slug),
    getStates(mod.slug),
  ]);
  const { t, tm, names, text } = page;
  const rows = page.rows[mod.slug] ?? [];
  const title = names.topic(mod);
  const group = getSuperCategoryBySlug(mod.superCategory);
  const { topics } = listTopics(getModulesForSuperCategory(mod.superCategory, INDIA_MODULES), page.rows);

  const shell = (lead: string, facts: ReactNode, content?: ReactNode) => (
    <main id="main-content" tabIndex={-1} className={`${s.main} ${hueClass(group?.hue)}`}>
      <SectionTabs
        mode="pages"
        label={tm("topicsIn", { group: group ? names.group(group) : t("name") })}
        items={topics.map((x) => ({ key: x.module.slug, href: `/${locale}/india/${x.module.slug}`, label: names.topic(x.module), icon: x.module.emoji, hue: group?.hue }))}
        current={mod.slug}
      />
      <div className={s.wrap}>
        <PageCard
          back={
            <>
              <Link href={`/${locale}/india`} className="ftp-page-back"><ArrowLeft size={16} aria-hidden /> {t("name")}</Link>
              {group && (
                <>
                  <span aria-hidden>/</span>
                  <Link href={`/${locale}/india/category/${group.slug}`} className="ftp-page-back">{names.group(group)}</Link>
                </>
              )}
            </>
          }
          emoji={mod.emoji}
          title={title}
          lead={lead}
          facts={facts}
        />
        {content}
      </div>
    </main>
  );

  if (mod.slug === "know-india-constitution") {
    return shell(
      tm("constitution.lead"),
      <FactChip kind="source" href={CONSTITUTION_SOURCE.url}>{CONSTITUTION_SOURCE.name}</FactChip>,
      <>
        <IndiaSection title={tm("constitution.timeline")}>
          <ol className={`${s.card} ${s.steps}`}>
            {CONSTITUTION_STEPS.map(([key, day]) => (
              <li key={key}>
                <b>{fmtDate(locale, `${day}T00:00:00+05:30`)}</b>
                <span>{tm(`constitution.steps.${key}`)}</span>
              </li>
            ))}
          </ol>
        </IndiaSection>
        <IndiaSection title={tm("constitution.articles")}>
          <dl className={s.minis}>
            {CONSTITUTION.articles.map((n) => (
              <div key={n} className="ftp-card">
                <Chip icon={ARTICLE_ICON[n]} />
                <dt>{tm("constitution.article", { n })}</dt>
                <dd>{tm(`constitution.named.a${n}`)}</dd>
              </div>
            ))}
          </dl>
        </IndiaSection>
      </>,
    );
  }

  const { figures, states, mix } = topicFigures(rows);
  const headline = headlineOf(figures);
  if (!headline) {
    const official = mod.sources.map((x) => INDIA_SOURCES[x.sourceKey]).find(Boolean);
    return shell(tm("none.lead", { module: title }), official && <p>{tm.rich("none.body", { source: official.name, a: outside(official.url) })}</p>);
  }

  const byKey = new Map(rows.map((r) => [r.metricKey, r]));
  const goals = (GOAL_PAIRS[mod.slug] ?? []).map((pair) => goalProgress(pair, byKey)).filter((g) => g !== null);
  const compared = comparedFigures(mod.slug, figures);
  const drawn = new Set([...goals.map((g) => g.goal.metricKey), ...compared.flatMap((c) => c.rows.map((r) => r.row.metricKey))]);
  const rest = figures.filter((r) => r !== headline && !drawn.has(r.metricKey));
  const answer = text(headline);
  const standing = isStandingFact(headline.metricKey);
  const period = periodOf(headline.source);
  const oldYear = standing || !oldFigureYear(headline.asOf) ? null : (period ?? oldFigureYear(headline.asOf));
  // A figure never breaks from its unit; "40%, 224 GW" may break after the comma.
  const show = (value: number, unit: string | null) => formatIndicatorText(t, locale, value, unit).replaceAll(" ", "\u00a0");
  const stateName = (slug: string, fallback: string) => (tStates.has(slug) ? tStates(slug) : fallback);

  // States: from the topic's own rows, or from the state table.
  const stateBars = states
    ? states.items.map(({ stateSlug, row }) => ({ key: stateSlug, name: stateName(stateSlug, row.metricLabel), value: row.value, text: show(row.value, row.unit) }))
    : breakdown.map((b) => ({ key: b.stateSlug, name: stateName(b.stateSlug, b.stateName), value: b.value, text: show(b.value, b.unit) }));
  const stateTitle = states?.crop ? tm(`states.crop.${states.crop}`) : tm("states.title", { measure: answer.label });
  const stateFrom = states?.items[0].row ?? breakdown[0];
  const other = mixRest(mix);
  const share = (v: number) => `${fmtDecimal(locale, v)}%`;

  // Where each figure comes from: one line per report, naming its figures.
  const reports = new Map<string, { source: string; url: string; labels: string[] }>();
  for (const r of figuresOf(rows)) {
    const key = `${r.source}|${r.sourceUrl}`;
    const entry = reports.get(key) ?? { source: r.source, url: r.sourceUrl, labels: [] };
    entry.labels.push(text(r).label);
    reports.set(key, entry);
  }
  const labelled = (quality: "derived" | "estimated") => figuresOf(rows).filter((r) => r.quality === quality).map((r) => text(r).label).join(", ");
  const derived = labelled("derived");
  const estimated = labelled("estimated");

  const simple = `simple.${mod.slug}.${headline.metricKey}`;
  const tiles = rest.slice(0, 4).map((r) => {
    const f = text(r);
    return { label: f.label, labelLang: f.labelLang, value: f.value, note: `${f.when}, ${f.source}`, icon: metricIcon(r.metricKey) };
  });
  const more = rest.slice(4);

  return shell(
    // A topic that gets its first figure has no line of its own yet.
    tm.has(`about.${mod.slug}`) ? tm(`about.${mod.slug}`) : tm("answer", { label: answer.label, value: answer.value }),
    <>
      <FactChip late={oldYear !== null}>{oldYear ? tm("old", { year: oldYear }) : standing ? tm("dateCap", { date: fmtDate(locale, headline.asOf) }) : whenText(locale, headline, true)}</FactChip>
      <FactChip kind="source" href={headline.sourceUrl} title={headline.source}>{answer.source}</FactChip>
    </>,
    <>
      <div className={s.lead} data-tiles={tiles.length}>
        <Answer title={tk("inSimpleWords")} value={answer.value} label={onlyRepeats(answer.label, answer.value) ? undefined : answer.label} labelLang={answer.labelLang} simple={tm.has(simple) ? tm(simple) : undefined} />
        <KeyFigures items={tiles} />
      </div>

      <div className={s.pictures}>
        {compared.map(({ id, rows: list }) => {
          const bars = list.map(({ row, name }) => ({ row, name: name === "india" ? t("name") : name ? stateName(name.state, row.metricLabel) : text(row).label }));
          const from = (row: Figure) => `${whenText(locale, row)}, ${sourceText(t, row.source)}`;
          const sameSource = bars.every((b) => from(b.row) === from(bars[0].row));
          return (
            <PictureBox key={id} icon={metricIcon(bars[0].row.metricKey)} title={tm(`compare.${id}`)} note={sameSource ? from(bars[0].row) : bars.map((b) => `${b.name}: ${from(b.row)}`).join(". ")}>
              <BarTable
                title={tm(`compare.${id}`)}
                columns={{ name: tm("states.name"), value: tm("states.value") }}
                bars={bars.map((b, i) => ({ key: b.row.metricKey, name: b.name, value: b.row.value, text: show(b.row.value, b.row.unit), light: i > 0 }))}
              />
            </PictureBox>
          );
        })}
        {goals.map((g) => {
          const pct = `${fmtDecimal(locale, g.pct, 0)}%`;
          return (
            <PictureBox key={g.goal.metricKey} icon={Target} title={tm("goal.title")} takeaway={tm("goal.takeaway", { label: g.labelKey ? tm(g.labelKey) : answer.label, pct })} note={`${tm("goal.goal")}: ${g.goal.source}`}>
              <div className={s.goal}>
                <GoalRing pct={g.pct} text={pct} />
                <BarTable
                  title={tm("goal.title")}
                  columns={{ name: tm("goal.name"), value: tm("goal.value") }}
                  bars={[
                    { key: "now", name: tm("goal.now"), value: g.nowValue, text: show(g.nowValue, g.goal.unit) },
                    { key: "goal", name: tm("goal.goal"), value: g.goal.value ?? 0, text: show(g.goal.value ?? 0, g.goal.unit), light: true },
                  ]}
                />
              </div>
            </PictureBox>
          );
        })}
        {mix.length > 0 && (
          <PictureBox
            icon={Zap}
            title={tm("mix.title")}
            takeaway={tm("mix.takeaway", { part: tm(`parts.${mix[0].part}`), pct: share(mix[0].row.value) })}
            note={tm("mix.note", { when: whenText(locale, mix[0].row), source: sourceText(t, mix[0].row.source) })}
          >
            <BarTable
              title={tm("mix.title")}
              columns={{ name: tm("mix.name"), value: tm("mix.value") }}
              bars={[
                ...mix.map((m) => ({ key: m.part, icon: PART_ICON[m.part], hue: PART_HUE[m.part], name: tm(`parts.${m.part}`), value: m.row.value, text: m.size ? `${share(m.row.value)}, ${show(m.size.value, m.size.unit)}` : share(m.row.value) })),
                ...(other ? [{ key: "other", icon: PART_ICON.other, hue: PART_HUE.other, name: tm("mix.other"), value: other, text: share(other) }] : []),
              ]}
            />
          </PictureBox>
        )}
        {series && (
          <PictureBox
            icon={ChartColumn}
            title={tm("trend.title")}
            takeaway={tm("trend.takeaway", {
              from: show(series.points[0].value, series.unit),
              fromYear: yearOf(series.points[0].date),
              to: show(series.points[series.points.length - 1].value, series.unit),
              toYear: yearOf(series.points[series.points.length - 1].date),
            })}
            note={tm("trend.note", { source: series.source })}
          >
            <BarTable
              title={tm("trend.title")}
              columns={{ name: tm("trend.name"), value: tm("trend.value") }}
              bars={series.points.map((p, i) => ({ key: p.date, name: yearOf(p.date), value: p.value, text: show(p.value, series.unit), light: i < series.points.length - 1 }))}
            />
          </PictureBox>
        )}
        {stateBars.length > 0 && stateFrom && (
          <PictureBox
            icon={MapPin}
            title={stateTitle}
            takeaway={tm("states.takeaway", { first: stateBars[0].name, value: stateBars[0].text })}
            note={tm("states.note", { when: whenText(locale, stateFrom), source: sourceText(t, stateFrom.source) })}
          >
            <BarTable title={stateTitle} columns={{ name: tm("states.name"), value: tm("states.value") }} bars={stateBars} />
          </PictureBox>
        )}
      </div>

      {more.length > 0 && (
        <IndiaSection title={tm("more")}>
          <RowList
            limit={FIRST_ROWS}
            words={{ all: tm("showAll", { n: more.length }), less: tm("showLess") }}
            rows={more.map((r) => {
              const f = text(r);
              return { key: r.metricKey, icon: metricIcon(r.metricKey), name: f.label, nameLang: f.labelLang, value: f.value, note: `${f.when}, ${f.source}` };
            })}
          />
        </IndiaSection>
      )}

      <TopicActions
        slug={mod.slug}
        shareText={`${title}, ${t("name")}. ${tm("answer", { label: answer.label, value: answer.value })} ${answer.when}, ${answer.source}.`}
        rows={figuresOf(rows).map((r) => ({ figure: text(r).label, value: r.value, unit: r.unit, period: text(r).when, source: r.source, source_url: r.sourceUrl }))}
      />

      <Fold title={tm("how.title")}>
        <p className={s.text}>{tm("how.dates")}</p>
        {derived && <p className={s.text}>{tm("how.derived", { labels: derived })}</p>}
        {estimated && <p className={s.text}>{tm("how.estimated", { labels: estimated })}</p>}
        {mod.legalNote && ti.has(`disclaimers.${mod.legalNote}`) && <p className={s.text}>{ti(`disclaimers.${mod.legalNote}`)}</p>}
        {mod.slug === "wildlife-tigers" && (
          <>
            {(["camera", "meaning", "gaps"] as const).map((k) => (
              <div key={k}>
                <h2 className={s.h4}>{tm(`tigers.${k}.title`)}</h2>
                <p className={s.text}>{tm(`tigers.${k}.body`)}</p>
              </div>
            ))}
            <p className={s.text}>{outside(TIGER_REPORT)(tm("how.openPdf"))}</p>
          </>
        )}
        <h2 className={s.h4}>{tm("how.sources")}</h2>
        <ul className={s.sources}>
          {[...reports.values()].map((r) => (
            <li key={r.source + r.url}>
              {r.labels.join(", ")}: {outside(r.url)(r.source)}
            </li>
          ))}
        </ul>
      </Fold>
    </>,
  );
}
