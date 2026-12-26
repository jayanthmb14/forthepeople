/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Shared parts of the pages made from checked facts (src/lib/facts):
//
//    FactStack    the page's column: even space between its cards
//    FactPair     two cards side by side on a wide screen
//    CompareCard  this district beside its state and India, and in words
//                 whether that is better, about the same or behind
//    LimitBar     one figure against a limit ("100 is all that is safe")
//    PhoneFold    closed at first on a phone, always open on a wide screen
//    AskWhy       two or three questions a citizen can ask, and whom
//    NextStep     one thing to do or read now
//    FactNotes    closed: source, date, and what the figure cannot tell
//
// Callers pass translated text; the common words are in "page_facts".
"use client";

import { useState } from "react";
import type React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight, CircleCheck, CircleHelp, Equal, ExternalLink, FilePen, TrendingDown, type LucideIcon } from "lucide-react";
import { IconChip, PictureCard, ShowAllButton } from "@/components/district/ui";
import { CompareBars } from "@/components/district/visuals";
import { TopicIcon } from "@/components/layout/TopicTile";
import { useFreshness } from "@/hooks/useFreshness";
import { topicApplies } from "@/lib/constants/state-config";
import { hueClass } from "@/lib/design/hues";
import { topicHasContent } from "@/lib/freshness";
import { topicHref } from "@/lib/topics";
import { useDistrictName, usePlaceText } from "@/i18n/client";
import { verdict, type Verdict } from "@/lib/facts/verdict";
import type { AreaKey, Comparison, FactSource } from "@/lib/facts";
import s from "./facts.module.css";

const VERDICT_ICON: Record<Verdict, LucideIcon> = { better: CircleCheck, same: Equal, behind: TrendingDown };

/** Better / about the same / behind: an icon and words, never colour alone. */
export function VerdictChip({ verdict: v, children }: { verdict: Verdict; children: React.ReactNode }) {
  const Icon = VERDICT_ICON[v];
  return (
    <span className={s.verdict} data-verdict={v}>
      <Icon size={18} aria-hidden />
      <span>{children}</span>
    </span>
  );
}

export function FactStack({ children }: { children: React.ReactNode }) {
  return <div className={s.stack}>{children}</div>;
}

export function FactPair({ children }: { children: React.ReactNode }) {
  return <div className={s.pair}>{children}</div>;
}

/** "Mumbai City" where a source counts parts of the district apart, else the district's name. */
export function useAreaName(state: string, district: string): (area: AreaKey | null) => string {
  const t = useTranslations("page_facts");
  const name = useDistrictName(state, district);
  return (area) => (area ? t(`area.${area}`) : name);
}

/**
 * CompareCard — bars for the district, its state and India, then one line
 * for each comparison. Bars only for figures we have; with fewer than two
 * there is nothing to compare and the card is not drawn.
 *
 * @prop format  The figure as shown ("66 of 100", "₹3.4 lakh").
 * @prop max     The end of the bars. Give 100 for "of 100": a full bar must mean all of it.
 * @prop hereName  Another name for the first bar (road figures are for a city).
 * @prop words   Other words than "is doing better than / is behind", for figures
 *               where that sounds wrong ("takes out more than"). All three, translated.
 * @prop note    One short line under the verdicts.
 */
export function CompareCard({
  c,
  state,
  district,
  title,
  icon,
  format,
  max,
  hereName,
  words,
  note,
}: {
  c: Comparison;
  state: string;
  district?: string;
  title: string;
  icon: LucideIcon;
  format: (n: number) => string;
  max?: number;
  hereName?: string;
  words?: (v: Verdict, names: { place: string; base: string }) => string;
  note?: React.ReactNode;
}) {
  const t = useTranslations("page_facts");
  const stateName = usePlaceText().state(state);
  const areaName = useAreaName(state, district ?? "");
  const rows = [
    ...c.here.map((h) => ({ key: h.area ?? "here", name: hereName ?? areaName(h.area), value: h.value, light: false })),
    ...(c.state === null ? [] : [{ key: "state", name: stateName, value: c.state, light: c.here.length > 0 }]),
    ...(c.india === null ? [] : [{ key: "india", name: t("india"), value: c.india, light: true }]),
  ];
  if (rows.length < 2) return null;
  const mine = c.here.length > 0 ? rows.slice(0, c.here.length) : c.state !== null ? rows.slice(0, 1) : [];
  const bases = rows.slice(mine.length);
  return (
    <PictureCard icon={icon} title={title}>
      <CompareBars label={title} max={max} rows={rows.map((r) => ({ label: r.name, value: r.value, text: format(r.value), light: r.light }))} />
      {c.good !== "none" && (
        <ul className={s.verdicts}>
          {mine.flatMap((m) =>
            bases.map((b) => {
              const v = verdict(m.value, b.value, c.good, c.tolerance);
              return v && <li key={m.key + b.key}><VerdictChip verdict={v}>{words ? words(v, { place: m.name, base: b.name }) : t(`verdict.${v}`, { place: m.name, base: b.name })}</VerdictChip></li>;
            }),
          )}
        </ul>
      )}
      {note && <p className={s.note}>{note}</p>}
    </PictureCard>
  );
}

/**
 * LimitBar — a figure against a limit. The mark stands where the limit is; past it the bar changes tone.
 *
 * @prop top  The end of the scale, when a card beside it must use the same one.
 */
export function LimitBar({ value, limit, label, text, limitText, top = Math.max(limit * 1.25, value * 1.05) }: { value: number; limit: number; label: React.ReactNode; text: string; limitText: string; top?: number }) {
  const at = (n: number) => `${(n / top) * 100}%`;
  return (
    <div className={s.limit}>
      <div className={s.limitHead}>
        <span className="ftp-body">{label}</span>
        <span className={`${s.limitValue} ftp-num`}>{text}</span>
      </div>
      <div aria-hidden className={s.limitTrack}>
        <span className={s.limitFill} style={{ width: at(Math.min(value, limit)) }} />
        {value > limit && <span className={s.limitOver} style={{ left: at(limit), width: at(value - limit) }} />}
        <span className={s.limitMark} style={{ left: at(limit) }} />
      </div>
      <p className={s.limitText} style={{ paddingLeft: `min(${at(limit)}, 100% - 11rem)` }}>{limitText}</p>
    </div>
  );
}

/**
 * PhoneFold — more to read in a card. A phone shows a button first, so the
 * page stays short; a wide screen has room and shows it at once.
 */
export function PhoneFold({ children }: { children: React.ReactNode }) {
  const t = useTranslations("page_facts");
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className={s.fold} data-open={open || undefined}>{children}</div>
      <div className={s.foldButton}><ShowAllButton expanded={open} total={1} label={t("more")} onToggle={() => setOpen((v) => !v)} /></div>
    </>
  );
}

/**
 * AskWhy — questions a reader can put to somebody, whom to ask, and the RTI
 * page. Questions, not claims: never "why did they fail".
 *
 * @prop why  One "why?" and its answer, only from what the page's data says
 *            ("Why is KRS going down? More water goes out than comes in.").
 *            It becomes the card's heading; questions and who may be left out.
 */
export function AskWhy({ base, questions = [], who, why }: { /** /<locale>/<state>/<district> */ base: string; questions?: string[]; who?: React.ReactNode; why?: { q: string; a: React.ReactNode } }) {
  const t = useTranslations("page_facts");
  return (
    <section className={`ftp-card ftp-edge-left ${s.ask}`}>
      <div className={s.askHead}>
        <IconChip icon={CircleHelp} size={36} />
        <h2>{why?.q ?? t("ask.title")}</h2>
      </div>
      {why && <p className={s.askAnswer}>{why.a}</p>}
      {questions.length > 0 && <ul className={s.askList}>{questions.map((q) => <li key={q}>{q}</li>)}</ul>}
      {who && (
        <>
          <p className={s.askWho}><strong>{t("ask.who")}</strong> {who}</p>
          <Link href={`${base}/file-rti`} className={s.askLink}>
            <FilePen size={18} aria-hidden />
            {t("ask.rti")}
          </Link>
        </>
      )}
    </section>
  );
}

/**
 * NextStep — the one thing to do or read after this page, in the colour of
 * that topic. The first of `options` that has something to show here is used,
 * so nobody is sent to an empty page.
 */
export function NextStep({ base, state, district, options }: { base: string; state: string; district: string; options: { topic: string; question: string; action: string }[] }) {
  const t = useTranslations("page_facts");
  const { datasets } = useFreshness(state, district);
  const x = options.find((o) => topicApplies(o.topic, state, district) && topicHasContent(o.topic, datasets));
  if (!x) return null;
  return (
    <Link href={topicHref(base, x.topic)} className={`ftp-card ftp-card-link ${hueClass(x.topic)} ${s.next}`}>
      <TopicIcon slug={x.topic} />
      <span className={s.nextWords}>
        <span className={s.nextLabel}>{t("next")}</span>
        <span className="ftp-title">{x.question}</span>
        <span className={s.nextAction}>{x.action}</span>
      </span>
      <ArrowRight size={20} aria-hidden className={s.nextArrow} />
    </Link>
  );
}

/**
 * FactNotes — source, date and limits; closed until the reader opens it.
 *
 * @prop checked  Another last line than "read from the official document twice",
 *                for figures that do not come from one.
 */
export function FactNotes({ sources, notes, checked }: { checked?: string; sources: { source: FactSource; /** What was read there, translated. */ what: string; /** Its period, translated. */ when: string }[]; notes: string[] }) {
  const t = useTranslations("page_facts");
  return (
    <details id="verify" className={`ftp-fold ${s.notes}`}>
      <summary><h2>{t("notes.title")}</h2></summary>
      <div className="ftp-fold-body ftp-how-body">
        <ul className={s.noteList}>{notes.map((n) => <li key={n}>{n}</li>)}</ul>
        <h3>{t("notes.source")}</h3>
        <ul className={s.sources}>
          {sources.map((x) => (
            <li key={x.what}>
              <a href={x.source.url} target="_blank" rel="noopener noreferrer">
                {x.what}
                <ExternalLink size={14} aria-hidden />
              </a>
              <span lang="en">{x.source.name}</span>
              <span>{x.when}</span>
            </li>
          ))}
        </ul>
        <p>{checked ?? t("notes.checked")}</p>
      </div>
    </details>
  );
}
