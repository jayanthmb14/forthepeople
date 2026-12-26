/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The facts of one state, for its page: four numbers at a glance, then groups
// of picture cards (who runs it, money, children, schools, nature and roads,
// symbols and holidays, help) and one closed part with every source.
// A card without a figure is not drawn, and a group without cards is not in
// the list, so a small union territory looks as finished as a big state.
// Drawn on the server: no script is sent for it but the list of holidays.

import type { ReactNode } from "react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ArrowRight, CircleCheck, CircleHelp, Equal, ExternalLink, Phone, TrendingDown } from "lucide-react";
import type { SectionTab } from "@/components/common/SectionTabs";
import { toHolidays } from "@/app/[locale]/[state]/[district]/holidays/holidays";
import { initialsOf } from "@/components/district/kit-logic";
import facts from "@/components/facts/facts.module.css";
import { formatDate } from "@/i18n/format-date";
import { intlLocale, NUMBER_LOCALE } from "@/i18n/languages";
import { ambulanceNumber } from "@/lib/civic/ambulance";
import { hueClass, type Hue } from "@/lib/design/hues";
import { factNumber, factRows, factSource } from "@/lib/facts";
import type { Verdict } from "@/lib/facts/verdict";
import { budgetOf, checkedOn, holidaysOf, measure, surveyOf, type Measure } from "./facts";
import { SYMBOL_EMOJI, symbolKey } from "./names";
import NextHolidays from "./NextHolidays";
import s from "./state.module.css";

type Group = "people" | "money" | "family" | "schools" | "nature" | "more" | "help";
const GROUPS: { key: Group; emoji: string; hue: Hue }[] = [
  { key: "people", emoji: "🏛️", hue: "indigo" },
  { key: "money", emoji: "💰", hue: "amber" },
  { key: "family", emoji: "👶", hue: "pink" },
  { key: "schools", emoji: "🏫", hue: "violet" },
  { key: "nature", emoji: "🌳", hue: "green" },
  { key: "more", emoji: "🌸", hue: "orange" },
  { key: "help", emoji: "☎️", hue: "teal" },
];
const has: Record<Group, (state: string) => boolean> = {
  people: (st) => factRows("who-runs-the-state", "state", st).length > 0,
  money: () => true,
  family: () => true,
  schools: () => true,
  nature: () => true,
  more: () => true,
  help: () => true,
};

export async function stateTabs(locale: string, state: string): Promise<{ label: string; items: SectionTab[] }> {
  const t = await getTranslations({ locale, namespace: "page_state-facts" });
  return {
    label: t("sections"),
    items: GROUPS.filter((g) => has[g.key](state)).map((g) => ({ key: g.key, href: `#${g.key}`, label: t(`tab.${g.key}`), icon: g.emoji, hue: g.hue })),
  };
}

const VERDICT_ICON = { better: CircleCheck, same: Equal, behind: TrendingDown };
const PART_EMOJI: Record<string, string> = {
  education: "🏫", health: "🏥", "rural-development": "🏡", "welfare-sc-st-obc-minorities": "🤝", agriculture: "🌾", irrigation: "💧",
  "roads-bridges": "🛣️", police: "👮", energy: "💡", "urban-development": "🏙️", "water-sanitation": "🚰", housing: "🏠",
};
/** Parts of the budget that are drawn; the smaller ones open on a press. */
const PARTS_SHOWN = 5;
/** Days are dated for India, whatever clock the page is made with. */
const noon = (day: string) => new Date(`${day}T12:00:00+05:30`);

/** What every part of the page needs: the words, and figures written one way. */
async function kit(locale: string) {
  const [t, names, help, days] = await Promise.all([
    getTranslations({ locale, namespace: "page_state-facts" }),
    getTranslations({ locale, namespace: "page_state-names" }),
    getTranslations({ locale, namespace: "page_citizen-corner" }),
    getTranslations({ locale, namespace: "page_holidays" }),
  ]);
  const num = (n: number, digits = 0) => new Intl.NumberFormat(NUMBER_LOCALE, { maximumFractionDigits: digits }).format(n);
  const date = (d: Date, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) => formatDate(d, intlLocale(locale), { ...opts, timeZone: "Asia/Kolkata" });
  /** A share as whole people of 100; one decimal where two unlike figures would look the same. */
  const share = (m: Pick<Measure, "value" | "india" | "verdict">) => {
    const close = m.india !== null && m.verdict !== "same" && Math.round(m.value) === Math.round(m.india) && m.value !== m.india;
    const write = (n: number) => (n > 0 && n < 1 && !close ? t("less1") : num(n, close ? 1 : 0));
    return { here: write(m.value), india: m.india === null ? null : write(m.india) };
  };
  const rupees = (n: number) => (n >= 100_000 ? t("lakh", { n: num(n / 100_000, 1) }) : t("money.rupees", { n: num(n) }));
  return { locale, t, names, help, days, num, date, share, rupees, rank: (m: Measure) => (m.rank ? t("rank", m.rank) : null) };
}
type Kit = Awaited<ReturnType<typeof kit>>;

/* ── Small parts ── */

function Verdicts({ k, m, words = "vs" }: { k: Kit; m: Measure; words?: "vs" | "nature.waterVs" | "nature.treesVs" }) {
  if (!m.verdict) return null;
  const Icon = VERDICT_ICON[m.verdict];
  const rank = k.rank(m);
  const said = (v: Verdict) => k.t(`${words}.${v}`);
  return (
    <p className={`${facts.verdict} ${s.verdict}`} data-verdict={m.verdict}>
      <Icon size={18} aria-hidden />
      <span>
        {said(m.verdict)}
        {rank && <span className={s.rank}><span className="sr-only">{k.t("rankSay")}: </span>{rank}</span>}
      </span>
    </p>
  );
}

function PCard({ emoji, title, children, wide }: { emoji: string; title: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <div className={`ftp-card ftp-edge-top ${s.card}${wide ? ` ${s.wide}` : ""}`}>
      <div className={s.head}>
        <span aria-hidden className={`ftp-icon-chip ftp-emoji ${s.chip}`}>{emoji}</span>
        <h3 className="ftp-title">{title}</h3>
      </div>
      {children}
    </div>
  );
}

interface BarRow { key: string; emoji?: string; label: ReactNode; text: ReactNode; value: number; mark?: number | null; markText?: string; light?: boolean }
/** Bars under each other. The dark line on a bar is the figure it is compared with. */
function Bars({ rows, max }: { rows: BarRow[]; max: number }) {
  const at = (n: number) => `${Math.min(100, (n / max) * 100)}%`;
  return (
    <ul className={s.bars}>
      {rows.map((r) => (
        <li key={r.key}>
          <span className={s.barHead}>
            <span>{r.emoji && <span aria-hidden className={`ftp-emoji ${s.barEmoji}`}>{r.emoji}</span>}{r.label}</span>
            <b className="ftp-num">{r.text}</b>
          </span>
          <span aria-hidden className={s.track}>
            <span className={r.light ? s.light : s.fill} style={{ width: at(r.value) }} />
            {typeof r.mark === "number" && <span className={s.tick} style={{ insetInlineStart: at(r.mark) }} />}
          </span>
          {r.markText && <span className="sr-only">{r.markText}</span>}
        </li>
      ))}
    </ul>
  );
}

/** Ten pictures, as many lit as there are tens in the share. */
function Ten({ emoji, value }: { emoji: string; value: number }) {
  return (
    <p aria-hidden className={`ftp-emoji ${s.ten}`}>
      {Array.from({ length: 10 }, (_, i) => <span key={i} data-off={i >= Math.round(value / 10) || undefined}>{emoji}</span>)}
    </p>
  );
}

function Big({ children, small }: { children: ReactNode; small?: ReactNode }) {
  return <p className={s.big}><b className="ftp-stat-value">{children}</b>{small && <span className={s.small}>{small}</span>}</p>;
}

function Ask({ k, group }: { k: Kit; group: "money" | "family" | "schools" | "nature" }) {
  return (
    <p className={s.ask}>
      <CircleHelp size={20} aria-hidden />
      <span><strong>{k.t("ask")}</strong> {k.t(`${group}.ask`)}</span>
    </p>
  );
}

/* ── At a glance ── */

export async function StateGlance({ locale, state, name, beside }: { locale: string; state: string; name: string; /** Beside the map: two and two. */ beside?: boolean }) {
  const k = await kit(locale);
  const { t } = k;
  const wave = surveyOf(state);
  const income = measure("income-per-person-state", "per-capita-nsdp-current", state);
  const shareTile = (key: "power" | "births" | "unemployed" | "forest", emoji: string, hue: Hue, m: Measure | null, words?: "nature.treesVs") => {
    if (!m) return null;
    const x = k.share(m);
    return { key, emoji, hue, m, words, value: t("of100", { n: x.here }), india: x.india && t("of100", { n: x.india }) };
  };
  const tiles = [
    income
      ? { key: "income" as const, emoji: "💰", hue: "amber" as Hue, m: income, words: undefined, value: k.rupees(income.value), india: income.india === null ? null : k.rupees(income.india) }
      : shareTile("power", "💡", "amber", measure(`${wave}-homes-electricity`, "homes-electricity", state)),
    shareTile("births", "👶", "pink", measure(`${wave}-births-in-hospital`, "births-in-hospital", state)),
    shareTile("unemployed", "🔎", "teal", measure("unemployment-rate", "unemployment-rate-15plus", state, { points: 0.5 })),
    shareTile("forest", "🌳", "green", measure("forest-cover-2023", "forest-cover-pct", state), "nature.treesVs"),
  ].filter((x) => x !== null);
  return (
    <section aria-labelledby="glance">
      <h2 id="glance" className={`ftp-h2 ${s.title}`}>{t("glance.title", { state: name })}</h2>
      <ul className={s.glance} data-beside={beside || undefined}>
        {tiles.map((x) => (
          <li key={x.key} className={`ftp-card ftp-edge-top ${hueClass(x.hue)} ${s.tile}`}>
            <span aria-hidden className={`ftp-icon-chip ftp-emoji ${s.chip}`}>{x.emoji}</span>
            <b className={`ftp-stat-value ${s.tileValue}`}>{x.value}</b>
            <span className={s.tileLabel}>{t(`glance.${x.key}`)}</span>
            {x.india && <span className={s.small}>{t("indiaValue", { value: x.india })}</span>}
            <Verdicts k={k} m={x.m} words={x.words} />
          </li>
        ))}
      </ul>
      <p className={`ftp-source ${s.under}`}>{t("rankNote")}</p>
    </section>
  );
}

/* ── The groups ── */

function People({ k, state }: { k: Kit; state: string }) {
  const { t } = k;
  const leaders = factRows("who-runs-the-state", "state", state).sort((a, b) => Number(b.metric === "chief-minister") - Number(a.metric === "chief-minister"));
  const seats = (["assembly", "lok-sabha", "rajya-sabha"] as const)
    .map((key) => ({ key, n: factNumber("state-basic-numbers", "state", state, `${key}-seats`) }))
    .filter((x) => x.n !== null);
  const checked = checkedOn("who-runs-the-state");
  return (
    <>
      <div className={s.halves}>
        <div className={s.column}>
          {leaders.map((r) => {
            const role = r.metric as "chief-minister" | "governor" | "lieutenant-governor";
            const since = r.since ? k.date(noon(r.since)) : null;
            const note = role === "chief-minister" && state === "uttar-pradesh" ? "uttar-pradesh" : role === "governor" && state === "tamil-nadu" ? "tamil-nadu" : null;
            return (
              <div key={r.metric} className={`ftp-card ftp-edge-top ${s.card}`}>
                <div className={s.person}>
                  <span aria-hidden className={`ftp-initials ${s.initials}`}>{initialsOf(String(r.value))}</span>
                  <div>
                    <p className="ftp-label">{t(`people.${role}`)}</p>
                    <h3 lang="en" className={s.leader}>{r.value}</h3>
                    {r.party && t.has(`people.party.${r.party}`) && <p className={s.small}>{t(`people.party.${r.party}`)}</p>}
                  </div>
                </div>
                <p className="ftp-body">{t(`people.job.${role}`)}</p>
                {since && <p className={s.small}>{note ? t(`people.note.${note}`, { date: since }) : t("people.since", { date: since })}</p>}
              </div>
            );
          })}
        </div>
        {seats.length > 0 && (
          <PCard emoji="🗳️" title={t("people.seats")}>
            <ul className={s.seats}>
              {seats.map((x) => <li key={x.key}><b className="ftp-num">{k.num(x.n!)}</b><span className="ftp-body">{t(`people.${x.key}`)}</span></li>)}
            </ul>
            <p className={s.small}>{t("people.change")}</p>
          </PCard>
        )}
      </div>
      {checked && <p className={`ftp-source ${s.under}`}>{t("people.checked", { date: k.date(checked) })}</p>}
    </>
  );
}

function Money({ k, state, name }: { k: Kit; state: string; name: string }) {
  const { t, num } = k;
  const b = budgetOf(state);
  const income = measure("income-per-person-state", "per-capita-nsdp-current", state);
  const work = measure("worker-population-ratio", "worker-population-ratio-15plus", state);
  const all = measure("unemployment-rate", "unemployment-rate-15plus", state, { points: 0.5 });
  const young = measure("youth-unemployment-rate", "unemployment-rate-15to29", state, { points: 1 });
  const rs = (n: number) => (n < 1 ? t("money.under1") : t("money.rupees", { n: num(n) }));
  const marked = b?.parts.some((x) => x.all !== null);
  const top = b ? Math.max(...b.parts.flatMap((x) => [x.value, x.all ?? 0])) * 1.05 : 1;
  const rows: BarRow[] = (b?.parts ?? []).map((x) => ({
    key: x.key, emoji: PART_EMOJI[x.key], label: t(`money.share.${x.key}`), text: rs(x.value), value: x.value, mark: x.all,
    markText: x.all === null ? undefined : t("money.all", { value: rs(x.all) }),
  }));
  const idle = [
    ...(all ? [{ key: "all", label: t("money.noneAll"), m: all }] : []),
    ...(young ? [{ key: "young", label: t("money.noneYoung"), m: young }] : []),
  ].map(({ key, label, m }): BarRow => {
    const x = k.share(m);
    return { key, label, text: t("of100", { n: x.here }), value: m.value, mark: m.india, markText: x.india ? t("indiaValue", { value: t("of100", { n: x.india }) }) : undefined };
  });
  return (
    <>
      <div className={s.grid}>
        {b && (
          <PCard emoji="🧾" title={t("money.budget")} wide>
            <p className="ftp-body">{t("money.budgetIntro", { state: name })}</p>
            <Bars rows={rows.slice(0, PARTS_SHOWN)} max={top} />
            {rows.length > PARTS_SHOWN && (
              <details className="ftp-fold">
                <summary>{t("money.more")}</summary>
                <Bars rows={rows.slice(PARTS_SHOWN)} max={top} />
              </details>
            )}
            {b.rest >= 1 && <p className={s.rest}><span>{t("money.rest")}</span><b className="ftp-num">{rs(b.rest)}</b></p>}
            <p className={s.small}>{marked ? t("money.mark") : state === "delhi" ? t("money.delhi") : null}</p>
          </PCard>
        )}
        {b && (
          <PCard emoji="📒" title={t("money.plan")}>
            <Big>{t("money.total", { n: num(b.total / 100_000, 1) })}</Big>
            <p className="ftp-body">{t("money.totalWhat")}</p>
            {b.own !== null && b.centre !== null && (
              <div className={s.from}>
                <h4 className="ftp-label">{t("money.from")}</h4>
                <span aria-hidden className={s.split}><span style={{ flex: b.own }} /><span style={{ flex: b.centre }} /></span>
                <dl>
                  <div><dt>{t("money.own")}</dt><dd className="ftp-num">{rs(b.own)}</dd></div>
                  <div><dt>{t("money.centre")}</dt><dd className="ftp-num">{rs(b.centre)}</dd></div>
                </dl>
              </div>
            )}
            {b.borrowed !== null && b.borrowed >= 1 && <p className="ftp-body">{t("money.borrow", { n: num(b.borrowed) })}</p>}
          </PCard>
        )}
        {income && (
          <PCard emoji="💰" title={t("money.income")}>
            <Bars
              max={Math.max(income.value, income.india ?? 0)}
              rows={[
                { key: "here", label: name, text: t("money.year", { n: num(income.value) }), value: income.value },
                ...(income.india === null ? [] : [{ key: "india", label: t("india"), text: t("money.year", { n: num(income.india) }), value: income.india, light: true }]),
              ]}
            />
            <Verdicts k={k} m={income} />
            <p className={s.small}>{t("money.month", { n: num(Math.round(income.value / 1200) * 100) })}</p>
          </PCard>
        )}
        {work && (
          <PCard emoji="🧑‍🌾" title={t("money.work")}>
            <Ten emoji="🧑" value={work.value} />
            <p className="ftp-body">{t("money.workText", { n: k.share(work).here })}</p>
            <Verdicts k={k} m={work} />
          </PCard>
        )}
        {idle.length > 0 && (
          <PCard emoji="🔎" title={t("money.none")}>
            <Bars rows={idle} max={Math.max(30, ...idle.map((r) => r.value))} />
            {young && <Verdicts k={k} m={young} />}
            <p className={s.small}>{t("money.noneText")} {t("schools.mark")}</p>
          </PCard>
        )}
      </div>
      <Ask k={k} group="money" />
    </>
  );
}

function Family({ k, state }: { k: Kit; state: string }) {
  const { t } = k;
  const wave = surveyOf(state);
  const vaccine = measure(`${wave}-children-fully-vaccinated`, "children-fully-vaccinated", state);
  const few = factRows(`${wave}-children-fully-vaccinated`, "state", state)[0]?.smallSample;
  const stunted = measure(`${wave}-children-stunted`, "children-stunted", state);
  const insured = measure(`${wave}-health-insurance`, "health-insurance", state);
  const older = (
    [
      ["toilet", "🚽", "improved-toilet"],
      ["fuel", "🍳", "clean-cooking-fuel"],
      ["women", "📖", "women-literate"],
      ["anaemia", "🩸", "women-anaemic"],
      ["childAnaemia", "🧒", "children-anaemic"],
    ] as const
  ).flatMap(([key, emoji, metric]) => {
    const m = measure(`nfhs5-${metric}`, metric, state);
    return m ? [{ key, emoji, m, x: k.share(m) }] : [];
  });
  return (
    <>
      <p className={s.when}>{t(wave === "nfhs6" ? "family.when" : "family.whenOld")}</p>
      <div className={s.grid}>
        {vaccine && (
          <PCard emoji="💉" title={t("family.vaccine")}>
            <Ten emoji="👶" value={vaccine.value} />
            <p className="ftp-body">{t("family.vaccineText", { n: k.share(vaccine).here })}</p>
            <Verdicts k={k} m={vaccine} />
            {few && <p className={s.small}>{t("family.small")}</p>}
          </PCard>
        )}
        {stunted && (
          <PCard emoji="📏" title={t("family.stunted")}>
            <Big small={stunted.india === null ? undefined : t("indiaValue", { value: t("of100", { n: k.share(stunted).india! }) })}>{t("of100", { n: k.share(stunted).here })}</Big>
            <p className="ftp-body">{t("family.stuntedText")}</p>
            <Verdicts k={k} m={stunted} />
          </PCard>
        )}
        {insured && (
          <PCard emoji="🩺" title={t("family.insurance")}>
            <div className={s.ringLine}>
              <Ring pct={insured.value} text={k.share(insured).here} />
              <p className="ftp-body">{t("family.insuranceText")}</p>
            </div>
            <Verdicts k={k} m={insured} />
          </PCard>
        )}
      </div>
      {older.length > 0 && (
        <details className="ftp-fold">
          <summary>{t("family.older")}</summary>
          <ul className={s.older}>
            {older.map((r) => (
              <li key={r.key}>
                <span aria-hidden className={`ftp-icon-chip ftp-emoji ${s.chip}`}>{r.emoji}</span>
                <span>
                  <span className="ftp-body">{t(`family.olderRow.${r.key}`)}</span>
                  <span className={s.olderValue}><b className="ftp-num">{t("of100", { n: r.x.here })}</b> <span className={s.small}>{r.x.india && t("indiaValue", { value: t("of100", { n: r.x.india }) })}</span></span>
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
      <Ask k={k} group="family" />
    </>
  );
}

function Ring({ pct, text }: { pct: number; text: string }) {
  const round = 2 * Math.PI * 40;
  return (
    <span className={s.ring}>
      <svg viewBox="0 0 92 92" aria-hidden focusable="false">
        <circle cx="46" cy="46" r="40" />
        <circle cx="46" cy="46" r="40" strokeDasharray={`${(round * Math.min(100, pct)) / 100} ${round}`} transform="rotate(-90 46 46)" />
      </svg>
      <b className="ftp-num">{text}</b>
    </span>
  );
}

function Schools({ k, state }: { k: Kit; state: string }) {
  const { t, num } = k;
  const left = measure("school-dropout-secondary", "dropout-secondary", state);
  const pupils = measure("pupils-per-teacher-secondary", "pupil-teacher-ratio-secondary", state);
  const have = (
    [
      ["electricity", "💡", "schools-with-electricity", "schools-functional-electricity"],
      ["computers", "🖥️", "schools-with-computers", "schools-computer-facility"],
      ["internet", "🌐", "schools-with-internet", "schools-internet-facility"],
    ] as const
  ).flatMap(([key, emoji, id, metric]): BarRow[] => {
    const m = measure(id, metric, state);
    if (!m) return [];
    const x = k.share(m);
    return [{ key, emoji, label: t(`schools.${key}`), text: t("of100", { n: x.here }), value: m.value, mark: m.india, markText: x.india ? t("indiaValue", { value: t("of100", { n: x.india }) }) : undefined }];
  });
  return (
    <>
      <p className={s.when}>{t("schools.when")}</p>
      <div className={s.grid}>
        {left && (
          <PCard emoji="🎒" title={t("schools.leave")}>
            <span aria-hidden className={s.squares}>{Array.from({ length: 100 }, (_, i) => <span key={i} data-on={i < Math.round(left.value) || undefined} />)}</span>
            <p className="ftp-body">{t("schools.leaveText", { n: k.share(left).here })}</p>
            <Verdicts k={k} m={left} />
          </PCard>
        )}
        {pupils && (
          <PCard emoji="🧑‍🏫" title={t("schools.teacher")}>
            <p aria-hidden className={`ftp-emoji ${s.class}`}>
              <span>🧑‍🏫</span>
              <span>{Array.from({ length: Math.round(pupils.value) }, (_, i) => <span key={i}>🧒</span>)}</span>
            </p>
            <p className="ftp-body">{t("schools.teacherText", { n: num(pupils.value) })}</p>
            <Verdicts k={k} m={pupils} />
          </PCard>
        )}
        {have.length > 0 && (
          <PCard emoji="🖥️" title={t("schools.have")}>
            <Bars rows={have} max={100} />
            <p className={s.small}>{t("schools.mark")}</p>
          </PCard>
        )}
      </div>
      <Ask k={k} group="schools" />
    </>
  );
}

function Nature({ k, state }: { k: Kit; state: string }) {
  const { t, num } = k;
  const water = measure("groundwater-extraction-2025", "gw-stage-pct", state);
  const areas = (metric: string) => factNumber("groundwater-extraction-2025", "state", state, metric);
  const total = areas("gw-units-total");
  const over = areas("gw-units-over-exploited");
  const trees = measure("forest-cover-2023", "forest-cover-pct", state);
  const change = factNumber("forest-cover-2023", "state", state, "forest-change-sqkm");
  // Never a place among states here: a big state has more accidents because it has more people.
  const deaths = factNumber("road-deaths", "state", state, "road-deaths");
  const accidents = factNumber("road-accidents", "state", state, "road-accidents");
  const span = water ? Math.max(125, water.value * 1.05) : 125;
  const at = (n: number) => `${(n / span) * 100}%`;
  return (
    <>
      <div className={s.grid}>
        {water && (
          <PCard emoji="💧" title={t("nature.water")}>
            <div className={hueClass("sky")}>
              <div className={facts.limitHead}>
                <span className="ftp-body">{t("nature.taken")}</span>
                <span className={`${facts.limitValue} ftp-num`}>{water.value < 1 ? t("less1") : num(water.value)}</span>
              </div>
              <div aria-hidden className={facts.limitTrack}>
                <span className={facts.limitFill} style={{ width: at(Math.min(100, water.value)) }} />
                {water.value > 100 && <span className={facts.limitOver} style={{ insetInlineStart: at(100), width: at(water.value - 100) }} />}
                <span className={facts.limitMark} style={{ insetInlineStart: at(100) }} />
              </div>
              <p className={`${facts.limitText} ${s.limitText}`}>{t("nature.limit")}</p>
            </div>
            {total !== null && total > 0 && over !== null && <p className="ftp-body">{over > 0 ? t("nature.areas", { over: num(over), total: num(total) }) : t("nature.areasNone", { total: num(total) })}</p>}
            <Verdicts k={k} m={water} words="nature.waterVs" />
            <p className={s.small}>{t("nature.waterWhen")}</p>
          </PCard>
        )}
        {trees && (
          <PCard emoji="🌳" title={t("nature.trees")}>
            <Ten emoji="🌳" value={trees.value} />
            <p className="ftp-body">{t("nature.treesText", { n: k.share(trees).here })}</p>
            <Verdicts k={k} m={trees} words="nature.treesVs" />
            <p className={s.small}>
              {change !== null && <>{Math.abs(change) < 1 ? t("nature.still") : t(change > 0 ? "nature.more" : "nature.less", { n: num(Math.abs(change)) })} </>}
              {t("nature.treesWhen")}
            </p>
          </PCard>
        )}
        {deaths !== null && (
          <PCard emoji="🛣️" title={t("roads.deaths")}>
            {deaths === 0 ? (
              <p className="ftp-body">{t("roads.none")}</p>
            ) : (
              <>
                <Big>{num(deaths)}</Big>
                <p className="ftp-body">{t("roads.people", { n: deaths })} {deaths >= 549 ? <strong>{t("roads.day", { n: num(deaths / 366) })}</strong> : deaths >= 18 ? <strong>{t("roads.month", { n: num(deaths / 12) })}</strong> : null}</p>
              </>
            )}
            {accidents !== null && accidents > 0 && <p className="ftp-body">{t("roads.accidents", { n: accidents, count: num(accidents) })}</p>}
            {deaths > 0 && <p className={s.small}>{t("roads.big")}</p>}
          </PCard>
        )}
      </div>
      <Ask k={k} group="nature" />
    </>
  );
}

function More({ k, state, name, holidaysHref }: { k: Kit; state: string; name: string; holidaysHref?: string }) {
  const { locale, t, names, days, date } = k;
  const symbols = (["state-animal", "state-bird", "state-tree", "state-flower"] as const).flatMap((metric) => {
    const value = factRows("state-symbols", "state", state, metric)[0]?.value;
    return value ? [{ metric, key: symbolKey(String(value)) }] : [];
  });
  const list = holidaysOf(state);
  const yesterday = new Date().getTime() - 86_400_000;
  const and = new Intl.ListFormat(intlLocale(locale));
  // Days that pass between two updates of the site drop out in the browser.
  const rows = toHolidays(list.rows)
    .filter((h) => noon(h.date).getTime() > yesterday)
    .slice(0, 14)
    .map((h) => ({
      date: h.date,
      name: and.format(h.names.map((key) => days(`name.${key}`))),
      day: String(Number(h.date.slice(8))),
      month: date(noon(h.date), { month: "short" }),
      weekday: date(noon(h.date), { weekday: "long" }),
      note: h.moon ? days("moon.short") : undefined,
    }));
  return (
    <div className={s.halves}>
      {symbols.length > 0 && (
        <PCard emoji="🌸" title={t("more.symbols", { state: name })}>
          <ul className={s.symbols}>
            {symbols.map((x) => (
              <li key={x.metric}>
                <span aria-hidden className={`ftp-emoji ${s.symbol}`}>{SYMBOL_EMOJI[x.key]}</span>
                <span className="ftp-label">{t(`more.${x.metric}`)}</span>
                <span className="ftp-title">{names(`symbol.${x.key}`)}</span>
              </li>
            ))}
          </ul>
          <p className={s.small}>{t("more.book")}{state === "karnataka" && <> {t("more.karnataka")}</>}</p>
        </PCard>
      )}
      <PCard emoji="📅" title={t("more.holidays")}>
        <NextHolidays rows={rows} over={t("more.over")} />
        <p className={s.small}>{list.own ? t("more.own") : t("more.central", { state: name })}</p>
        {holidaysHref && <p className={s.end}><Link href={holidaysHref} className="ftp-link">{t("more.all")} <ArrowRight size={16} aria-hidden /></Link></p>}
      </PCard>
    </div>
  );
}

function Help({ k, state }: { k: Kit; state: string }) {
  const { t, help } = k;
  const row = (metric: string) => factRows("state-help-links", "state", state, metric)[0];
  const women = row("women-helpline");
  const complaint = row("grievance-helpline");
  // The national numbers and what they are for are those of the Citizen Corner.
  const phones = [
    { key: "national", number: "112", name: help("helplines.national.name"), text: help("helplines.national.when") },
    { key: "ambulance", number: ambulanceNumber(state), name: help("helplines.ambulance.name"), text: help("helplines.ambulance.when") },
    ...(women ? [{ key: "women", number: String(women.value), name: help("helplines.women.name"), text: help("helplines.women.when") }] : []),
    { key: "child", number: "1098", name: help("helplines.child.name"), text: help("helplines.child.when") },
    { key: "cyber", number: "1930", name: help("helplines.cyber.name"), text: help("helplines.cyber.when") },
    ...(complaint ? [{ key: "complaint", number: String(complaint.value), name: t("help.grievance-helpline"), text: t("help.grievance-portal.text") }] : []),
  ].filter((p, i, all) => all.findIndex((q) => q.number === p.number) === i);
  const sites = [
    ...(["grievance-portal", "citizen-services", "rti-online"] as const).flatMap((key) => {
      const r = row(key);
      if (!r) return [];
      const some = key === "rti-online" && r.note ? ` ${t("help.rti-some")}` : "";
      return [{ key: key as string, emoji: { "grievance-portal": "📣", "citizen-services": "📄", "rti-online": "✍️" }[key], url: String(r.value), name: t(`help.${key}.name`), text: t(`help.${key}.text`) + some }];
    }),
    ...(row("rti-online") ? [] : [{ key: "rti-centre", emoji: "✍️", url: "https://rtionline.gov.in/", name: t("help.rti-centre.name"), text: t("help.rti-centre.text") }]),
    ...factRows("where-to-look-for-work", "india", "india").slice(0, 1).map((r) => ({ key: "job-portal", emoji: "🧰", url: String(r.value), name: t("help.job-portal.name"), text: t("help.job-portal.text") })),
  ];
  const checked = checkedOn("state-help-links");
  return (
    <>
      <ul className={s.phones}>
        {phones.map((p) => (
          <li key={p.key} className={`ftp-card ${s.phone}`}>
            <span className={s.dayName}>
              <span className="ftp-title">{p.name}</span>
              <span className={s.small}>{p.text}</span>
            </span>
            <a href={`tel:${p.number.replace(/\s/g, "")}`} className={s.dial} aria-label={`${t("help.call")}: ${p.name}, ${p.number}`}>
              <Phone size={18} aria-hidden /> <b className="ftp-num">{p.number}</b>
            </a>
          </li>
        ))}
      </ul>
      <h3 className={`ftp-title ${s.sitesTitle}`}>{t("help.sites")}</h3>
      <ul className={s.sites}>
        {sites.map((x) => (
          <li key={x.key}>
            <a href={x.url} target="_blank" rel="noopener noreferrer" className={`ftp-card ftp-card-link ${s.site}`}>
              <span aria-hidden className={`ftp-icon-chip ftp-emoji ${s.chip}`}>{x.emoji}</span>
              <span className={s.dayName}>
                <span className="ftp-title">{x.name}</span>
                <span className={s.small}>{x.text}</span>
                <span className={`${s.small} ${s.host}`} lang="en">{new URL(x.url).host.replace(/^www\./, "")}</span>
              </span>
              <ExternalLink size={16} aria-hidden />
            </a>
          </li>
        ))}
      </ul>
      {checked && <p className={`ftp-source ${s.under}`}>{t("help.checked", { date: k.date(checked) })}</p>}
    </>
  );
}

export async function StateFacts({ locale, state, name, holidaysHref }: { locale: string; state: string; name: string; holidaysHref?: string }) {
  const k = await kit(locale);
  const { t } = k;
  const body: Record<Group, ReactNode> = {
    people: <People k={k} state={state} />,
    money: <Money k={k} state={state} name={name} />,
    family: <Family k={k} state={state} />,
    schools: <Schools k={k} state={state} />,
    nature: <Nature k={k} state={state} />,
    more: <More k={k} state={state} name={name} holidaysHref={holidaysHref} />,
    help: <Help k={k} state={state} />,
  };
  const symbols = factRows("state-symbols", "state", state).length > 0;
  return GROUPS.filter((g) => has[g.key](state)).map((g) => (
    <section key={g.key} id={g.key} data-section="" className={`${hueClass(g.hue)} ${s.group}`}>
      <h2 className={`ftp-h2 ${s.groupTitle}`}>
        <span aria-hidden className={`ftp-icon-chip ftp-emoji ${s.groupChip}`}>{g.emoji}</span>
        {g.key === "more" && !symbols ? t("more.titleHolidays") : t(`${g.key}.title`)}
      </h2>
      {body[g.key]}
    </section>
  ));
}

/* ── Sources ── */

/** Closed: what the figures cannot tell, then every source with its period. */
export async function StateNotes({ locale, state, census, map }: { locale: string; state: string; census: boolean; map: boolean }) {
  const { t, date } = await kit(locale);
  const wave = surveyOf(state);
  const day = (id: string) => { const d = checkedOn(id); return d ? date(d) : ""; };
  const has = (id: string) => factRows(id, "state", state).length > 0;
  const listed: { id: string; when: string }[] = [
    { id: "who-runs-the-state", when: day("who-runs-the-state") },
    { id: "state-basic-numbers", when: day("who-runs-the-state") },
    { id: "state-budget-2026-27", when: "2026-27" },
    { id: "income-per-person-state", when: "2024-25" },
    { id: "unemployment-rate", when: "2025" },
    ...(wave === "nfhs6" ? [{ id: "nfhs6-children-stunted", when: "2023-24" }] : []),
    { id: "nfhs5-children-stunted", when: "2019-21" },
    { id: "school-dropout-secondary", when: "2025-26" },
    { id: "groundwater-extraction-2025", when: "2025" },
    { id: "forest-cover-2023", when: "2023" },
    { id: "road-deaths", when: "2024" },
    { id: "state-symbols", when: "2017" },
    { id: "state-help-links", when: day("state-help-links") },
  ].filter((x) => has(x.id));
  const holidays = holidaysOf(state).own ? factRows("public-holidays-2027", "state", state)[0] : factRows("public-holidays-2027", "india", "india")[0];
  const sources = [
    ...listed.map((x) => {
      const row = factRows(x.id, "state", state)[0];
      // The budget has one document for each state; the other files are for all states.
      const src = factSource(x.id, x.id === "state-budget-2026-27" ? row : undefined);
      return { what: t(`notes.src.${x.id}`), name: src.name, url: src.url, when: x.when };
    }),
    { what: t("notes.src.public-holidays-2027"), name: factSource("public-holidays-2027").name.replace(/ \(see bySlug\)/, ""), url: factSource("public-holidays-2027", holidays).url, when: "2027" },
    ...(census ? [{ what: t("notes.src.registry"), name: "Census of India", url: "https://censusindia.gov.in/", when: "2011" }] : []),
    ...(map ? [{ what: t("notes.src.map"), name: "DataMeet (CC-BY 4.0)", url: "https://github.com/datameet/maps", when: "" }] : []),
  ];
  const notes = [
    t("notes.average"),
    t("notes.survey"),
    ...(has("income-per-person-state") ? [t("notes.income")] : []),
    ...(has("state-budget-2026-27") ? [t("notes.budget")] : []),
    ...(["jammu-kashmir", "ladakh"].includes(state) ? [t("notes.border")] : []),
    ...(state === "west-bengal" ? [t("notes.bengal")] : []),
    ...(has("state-symbols") ? [t("notes.symbols")] : []),
    t("notes.list"),
  ];
  return (
    <details id="verify" className={`ftp-fold ${facts.notes}`}>
      <summary><h2>{t("notes.title")}</h2></summary>
      <div className={`ftp-fold-body ${s.notesBody}`}>
        <ul className={facts.noteList}>{notes.map((n) => <li key={n}>{n}</li>)}</ul>
        <h3>{t("notes.source")}</h3>
        <ul className={`${facts.sources} ${s.sourceList}`}>
          {sources.map((x) => (
            <li key={x.what}>
              <a href={x.url} target="_blank" rel="noopener noreferrer">{x.what} <ExternalLink size={14} aria-hidden /></a>
              <span lang="en">{x.name}</span>
              {x.when && <span>{x.when}</span>}
            </li>
          ))}
        </ul>
        <p>{t("notes.checked")}</p>
      </div>
    </details>
  );
}
