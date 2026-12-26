/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// One question at a time, three choices, and the answer at once: an icon and
// words, one line that explains it, and the page where it comes from. The
// answers stay in this page's memory: nothing is stored and nothing is sent.
// Words: page_quiz; common ones in page_facts.
"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight, Check, CircleCheck, CookingPot, BookOpen, Droplets, Equal, Factory, Landmark, Lightbulb, PartyPopper, RotateCcw, Sun, Thermometer, ThermometerSnowflake, ThermometerSun, X, type LucideIcon } from "lucide-react";
import { IconChip, ModulePage, PageHeader, PictureCard, PrimaryButton, ToolbarButton } from "@/components/district/ui";
import { FactNotes, FactStack, NextStep, useAreaName } from "@/components/facts/parts";
import { PageActions } from "@/components/district/page-kit";
import ShareButton from "@/components/district/ShareButton";
import { useFormat } from "@/i18n/client";
import { hueClass } from "@/lib/design/hues";
import { topicHref } from "@/lib/topics";
import type { AreaKey, FactSource } from "@/lib/facts";
import type { PlaceKind } from "@/lib/facts/monuments";
import type { QuizTopic, Way } from "@/lib/facts/quiz";
import ProductPicture from "../made-here/ProductPicture";
import PlaceIcon from "../places/PlaceIcon";
import s from "./quiz.module.css";

type Named = { text: string; from: string };
export type Question = { topic: QuizTopic; source: FactSource; when: string; right: number } & (
  | { kind: "place"; at: string; options: (Named & { place: PlaceKind })[] }
  | { kind: "product"; options: (Named & { product: string })[] }
  | { kind: "climate"; then: number; now: number; options: { way: Way }[] }
  | { kind: "hotdays"; options: { n: number }[] }
  | { kind: "cooking" | "reading" | "water"; area: AreaKey | null; india: number | null; options: { n: number }[] }
);

const ICON: Record<Question["kind"], LucideIcon> = { place: Landmark, product: Factory, climate: Thermometer, hotdays: Sun, cooking: CookingPot, reading: BookOpen, water: Droplets };
const WAY_ICON: Record<Way, LucideIcon> = { warmer: ThermometerSun, same: Equal, cooler: ThermometerSnowflake };

export default function QuizView({ locale, state, district, questions }: { locale: string; state: string; district: string; questions: Question[] }) {
  const t = useTranslations("page_quiz");
  const f = useFormat();
  const id = useId();
  const areaName = useAreaName(state, district);
  const place = areaName(null);
  const base = `/${locale}/${state}/${district}`;
  const total = questions.length;

  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  const answer = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  // A new question or the result: the keyboard and the screen reader start at its heading.
  useEffect(() => {
    if (moved.current) heading.current?.focus();
  }, [step]);
  // On a phone the answer can be below the screen.
  const given = answers[step];
  useEffect(() => {
    if (given !== undefined) answer.current?.scrollIntoView({ block: "nearest" });
  }, [given]);
  const go = (to: number) => {
    moved.current = true;
    if (to === 0) setAnswers([]);
    setStep(to);
  };

  const score = questions.filter((q, i) => answers[i] === q.right).length;
  const done = step >= total;
  const degree = (n: number) => f.number(n, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  const ask = (q: Question) => t(`ask.${q.kind}`, { place: "area" in q ? areaName(q.area) : place });
  /** What is true, in one sentence. */
  const fact = (q: Question): string => {
    switch (q.kind) {
      case "place": return t(q.at === place ? "fact.placeHere" : "fact.place", { name: q.options[q.right].text, at: q.at });
      case "product": return t("fact.product", { name: q.options[q.right].text, place });
      case "climate": return t("fact.climate", { place, then: degree(q.then), now: degree(q.now) });
      case "hotdays": return t("fact.hotdays", { n: q.options[q.right].n, place });
      default: return t(`fact.${q.kind}`, { n: q.options[q.right].n, place: areaName(q.area) });
    }
  };
  /** And one more: where the other choices belong, or what India's figure is. */
  const more = (q: Question): string => {
    if (q.kind === "place" || q.kind === "product") {
      const [a, b] = q.options.filter((_, i) => i !== q.right);
      return t(`more.${q.kind}`, { x: a.text, xIn: a.from, y: b.text, yIn: b.from });
    }
    if (q.kind === "climate" || q.kind === "hotdays") return t("more.climate");
    if (q.kind === "water" && q.options[q.right].n > 100) return t("more.over");
    return q.india === null ? "" : t("more.india", { n: q.india });
  };

  // A function, not a component, so that the button stays the same one and keeps the keyboard's place.
  const choice = (q: Question, i: number) => {
    const answered = answers[step] !== undefined;
    const o = q.options[i];
    const state = !answered ? undefined : i === q.right ? "right" : i === answers[step] ? "wrong" : "rest";
    const text = "text" in o ? o.text : "way" in o ? t(`way.${o.way}`) : t(`unit.${q.kind as "cooking"}`, { n: o.n });
    const picture = "place" in o ? <PlaceIcon kind={o.place} /> : "product" in o ? <ProductPicture product={o.product} /> : "way" in o ? <IconChip icon={WAY_ICON[o.way]} size={44} /> : null;
    return (
      <button
        key={`${step}-${i}`}
        type="button"
        className={s.choice}
        data-state={state}
        aria-pressed={answered ? i === answers[step] : undefined}
        aria-disabled={answered || undefined}
        onClick={() => {
          if (!answered) setAnswers((a) => [...a.slice(0, step), i]);
        }}
      >
        {picture}
        <span className={s.text}>
          <span className={"n" in o ? `${s.big} ftp-num` : undefined}>{text}</span>
          {state === "right" && <span className={s.mark}>{i === answers[step] ? t("mark.yours") : t("mark.right")}</span>}
          {state === "wrong" && <span className={s.mark}>{t("mark.wrong")}</span>}
        </span>
        {state === "right" && <Check size={22} aria-hidden />}
        {state === "wrong" && <X size={22} aria-hidden />}
      </button>
    );
  };

  const q = questions[step];
  const answered = answers[step] !== undefined;
  const right = q && answers[step] === q.right;

  return (
    <ModulePage>
      <PageHeader title="" description={t("intro", { n: total, place })} />

      <FactStack>
        {!done && (
          <PictureCard icon={ICON[q.kind]} title={t("progress", { i: step + 1, n: total })} className={hueClass(q.topic)}>
            <div aria-hidden className={s.steps}>
              {questions.map((x, i) => <span key={i} data-now={i === step || undefined} data-done={i < step || undefined} />)}
            </div>
            <h3 ref={heading} tabIndex={-1} id={id} className={s.question}>{ask(q)}</h3>
            <div role="group" aria-labelledby={id} className={s.choices}>
              {q.options.map((_, i) => choice(q, i))}
            </div>
            <div ref={answer} role="status" className={s.status}>
              {answered && (
                <div className={s.answer} data-right={right || undefined}>
                  {right ? <CircleCheck size={24} aria-hidden /> : <Lightbulb size={24} aria-hidden />}
                  <p>
                    <strong>{t(right ? "right" : "notQuite")}</strong> {fact(q)} {more(q)}
                  </p>
                </div>
              )}
            </div>
            {answered && (
              <div className={s.actions}>
                <PrimaryButton onClick={() => go(step + 1)}>{t(step + 1 < total ? "next" : "result")}<ArrowRight size={18} aria-hidden /></PrimaryButton>
                <ToolbarButton href={topicHref(base, q.topic)}>{t(`topic.${q.topic}`)}</ToolbarButton>
              </div>
            )}
          </PictureCard>
        )}

        {done && (
          <PictureCard icon={PartyPopper} title={t("done")}>
            <h3 ref={heading} tabIndex={-1} className={s.score}>
              <span className="ftp-num">{t("score", { n: score, total })}</span>
            </h3>
            <p className={s.cheer}>{t(score === total ? "cheer.all" : score * 2 > total ? "cheer.most" : "cheer.some", { place })}</p>
            <h4 className={s.learned}>{t("learned", { place })}</h4>
            <ul className={s.list}>
              {questions.map((x, i) => {
                const ok = answers[i] === x.right;
                const Mark = ok ? CircleCheck : Lightbulb;
                return (
                  <li key={i} className={hueClass(x.topic)}>
                    <Link href={topicHref(base, x.topic)} className={`ftp-card-link ${s.item}`}>
                      <IconChip icon={ICON[x.kind]} size={44} />
                      <span className={s.text}>
                        <span>{fact(x)}</span>
                        <span className={s.small}><Mark size={16} aria-hidden /> {t(ok ? "knew" : "newToYou")}</span>
                      </span>
                      <ArrowRight size={18} aria-hidden />
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className={s.actions}>
              <ShareButton text={t("share", { n: score, total, place })} />
              <ToolbarButton icon={RotateCcw} onClick={() => go(0)}>{t("again")}</ToolbarButton>
            </div>
          </PictureCard>
        )}

        <NextStep
          base={base}
          state={state}
          district={district}
          options={[
            { topic: "scorecard", question: t("nextScore.q"), action: t("nextScore.a") },
            { topic: "places", question: t("nextPlaces.q"), action: t("nextPlaces.a") },
          ]}
        />
        <FactNotes
          notes={[t("notes.choices"), t("notes.private"), t("notes.old"), ...(district === "mumbai" ? [t("notes.mumbai")] : []), ...(district === "new-delhi" ? [t("notes.delhi")] : [])]}
          // Before the end the names of the sources only, not the answers.
          sources={questions.filter((x, i) => questions.findIndex((y) => y.source.name === x.source.name) === i).map((x) => ({ source: x.source, what: t(`source.${x.topic}`), when: x.when }))}
        />
        {!done && <PageActions locale={locale} district={district} moduleSlug="quiz" compare={false} shareText={t("shareStart", { place })} />}
      </FactStack>
    </ModulePage>
  );
}
