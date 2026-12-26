/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The pattern is that of GroundwaterView. Its picture: a hundred parts of
// land, a tree on each one that is under trees. Words: "page_trees".
"use client";

import { useTranslations } from "next-intl";
import { ArrowDown, ArrowUp, Equal, Scale, Sprout, TreePine, Trees } from "lucide-react";
import { ModulePage, PageHeader, PictureCard, SimpleWords } from "@/components/district/ui";
import { AskWhy, CompareCard, FactNotes, FactPair, FactStack, NextStep, useAreaName } from "@/components/facts/parts";
import { PageActions } from "@/components/district/page-kit";
import { useFormat, usePlaceText } from "@/i18n/client";
import type { Comparison, FactSource } from "@/lib/facts";
import s from "./trees.module.css";

/** Cities with hardly any open land: beside a whole state that is not a race. */
const CROWDED = ["chennai", "hyderabad", "kolkata", "mumbai"];
const ACRES_IN_SQKM = 247.105;
/** 294 → 290, 39.5 → 40: "about", in two figures. */
const roughly = (n: number) => Number(n.toPrecision(2));

/** Under 1 in 100 of the forest there was: hardly a change. */
function direction(change: number, now: number): "more" | "less" | "same" {
  if (Math.abs(change) < (now - change) * 0.01) return "same";
  return change > 0 ? "more" : "less";
}
const DIRECTION_ICON = { more: ArrowUp, less: ArrowDown, same: Equal };

/** Ten rows of ten parts of land; the first `n` carry a tree. */
function TreeField({ n }: { n: number }) {
  return (
    <div aria-hidden className={s.field}>
      {Array.from({ length: 100 }, (_, i) => <span key={i} className={i < n ? s.tree : s.land}>{i < n && <TreePine />}</span>)}
    </div>
  );
}

export default function TreesView({ locale, state, district, cover, area, change, source }: { locale: string; state: string; district: string; cover: Comparison; area: Comparison; change: Comparison; source: FactSource }) {
  const t = useTranslations("page_trees");
  const f = useFormat();
  const areaName = useAreaName(state, district);
  const stateName = usePlaceText().state(state);
  const name = areaName(null);
  const base = `/${locale}/${state}/${district}`;
  const [a, b] = cover.here.map((h) => ({ ...h, n: Math.round(h.value) }));
  const fields = a ? cover.here.map((h) => ({ key: h.area ?? "here", name: areaName(h.area), n: Math.round(h.value) })) : [{ key: "state", name: stateName, n: Math.round(cover.state ?? 0) }];

  const answer = !a
    ? t("answer.none", { district: name, state: stateName, n: Math.round(cover.state ?? 0) })
    : b
      ? t("answer.two", { a: areaName(a.area), x: a.n, b: areaName(b.area), y: b.n })
      : t("answer.one", { district: name, n: a.n });

  const sqkm = (v: number) => t(v > 0 ? "change.more" : "change.less", { n: f.number(Math.abs(v)) });
  const changes = change.here.flatMap((c) => {
    const now = area.here.find((x) => x.area === c.area)?.value;
    return now === undefined ? [] : [{ key: c.area ?? "here", name: areaName(c.area), value: c.value, way: direction(c.value, now) }];
  });
  const wider = [...(change.state === null ? [] : [{ name: stateName, value: change.state }]), ...(change.india === null ? [] : [{ name: t("india"), value: change.india }])];

  return (
    <ModulePage>
      <PageHeader title="" description={answer} />

      <FactStack>
        <FactPair>
          <PictureCard icon={Trees} title={t("field.title")}>
            <div className={fields.length > 1 ? s.two : undefined}>
              {fields.map((x) => (
                <div key={x.key} className={fields.length > 1 ? undefined : s.one}>
                  <TreeField n={x.n} />
                  <p className={s.count}>
                    <span className={`${s.big} ftp-num`}>{t("of", { n: x.n })}</span>
                    <span className="ftp-body">{x.name}</span>
                  </p>
                </div>
              ))}
            </div>
            <p className={s.small}>{t("field.counts")}</p>
          </PictureCard>

          <CompareCard c={cover} state={state} district={district} title={t("compare")} icon={Scale} max={100} format={(v) => t("of", { n: Math.round(v) })} words={(v, names) => t(`verdict.${v}`, names)} note={CROWDED.includes(district) ? t("crowded") : undefined} />
        </FactPair>

        {changes.length > 0 && (
          <PictureCard icon={Sprout} title={t("change.title")}>
            <ul className={s.changes}>
              {changes.map((c) => {
                const Icon = DIRECTION_ICON[c.way];
                return (
                  <li key={c.key} className={s.change}>
                    <span aria-hidden className={s.arrow} data-way={c.way}><Icon size={26} /></span>
                    <span>
                      <span className="ftp-title">{changes.length > 1 ? `${c.name}: ` : ""}{t(`way.${c.way}`)}</span>
                      <span className={`ftp-body ${s.line}`}>{sqkm(c.value)} {t("change.acres", { n: f.number(roughly(Math.abs(c.value) * ACRES_IN_SQKM)) })}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className={s.small}>{wider.map((w) => `${w.name}: ${sqkm(w.value)}`).join(" ")}</p>
          </PictureCard>
        )}

        <SimpleWords title={t("why.title")}>{t("why.body")}</SimpleWords>
        <AskWhy base={base} questions={[t("ask.q1"), t("ask.q2"), t("ask.q3")]} who={t("ask.who")} />
        <NextStep
          base={base}
          state={state}
          district={district}
          options={[
            { topic: "climate", question: t("next.q"), action: t("next.a") },
            { topic: "groundwater", question: t("nextWater.q"), action: t("nextWater.a") },
            { topic: "weather", question: t("nextSky.q"), action: t("nextSky.a") },
          ]}
        />
        <FactNotes
          notes={[t("notes.what"), t("notes.kind"), t("notes.change"), ...(district === "mumbai" ? [t("notes.mumbai")] : []), ...(district === "new-delhi" ? [t("notes.delhi")] : [])]}
          sources={[{ source, what: t("source"), when: t("when") }]}
        />
        <PageActions locale={locale} district={district} moduleSlug="trees" compare={false} shareText={answer} />
      </FactStack>
    </ModulePage>
  );
}
