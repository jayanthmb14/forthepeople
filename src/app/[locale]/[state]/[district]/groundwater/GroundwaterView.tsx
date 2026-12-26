/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The pattern of every page made from checked facts:
//   header     the answer in one or two sentences
//   picture    the one figure, drawn against what it means
//   compare    next to the state and India, with a plain verdict
//   why        two or three sentences: what it does to daily life
//   ask        questions a citizen can put to somebody, and to whom
//   next       one next step
//   notes      closed: source, date, what the figure cannot tell
// Words live in "page_groundwater"; common ones in "page_facts".
"use client";

import { useTranslations } from "next-intl";
import { Droplet, Layers, Scale } from "lucide-react";
import { ModulePage, PageHeader, PictureCard, SimpleWords } from "@/components/district/ui";
import { ShareBar } from "@/components/district/pictures";
import { AskWhy, CompareCard, FactNotes, FactPair, FactStack, LimitBar, NextStep, useAreaName } from "@/components/facts/parts";
import { PageActions } from "@/components/district/page-kit";
import { useFormat, usePlaceText } from "@/i18n/client";
import type { AreaKey, Comparison, FactSource } from "@/lib/facts";
import { BLOCK_KINDS, type Blocks } from "./blocks";

const COLOR: Record<(typeof BLOCK_KINDS)[number], string> = {
  safe: "var(--ftp-live)",
  "semi-critical": "color-mix(in srgb, var(--ftp-warn) 45%, var(--ftp-surface))",
  critical: "var(--ftp-warn)",
  "over-exploited": "var(--ftp-danger)",
  saline: "color-mix(in srgb, var(--ftp-text-2) 60%, var(--ftp-surface))",
};

export default function GroundwaterView({ locale, state, district, taken, blocks, source }: { locale: string; state: string; district: string; taken: Comparison; blocks: Blocks[]; source: FactSource }) {
  const t = useTranslations("page_groundwater");
  const f = useFormat();
  const areaName = useAreaName(state, district);
  const stateName = usePlaceText().state(state);
  const name = areaName(null);
  const n = (v: number) => f.number(Math.round(v));
  const base = `/${locale}/${state}/${district}`;
  const [a, b] = taken.here;
  // Both cards on one scale, so the same figure has the same length in each.
  const top = Math.max(125, ...[...taken.here.map((h) => h.value), taken.state ?? 0, taken.india ?? 0].map((v) => v * 1.05));

  const answer = !a
    ? t("answer.none", { district: name, state: stateName, n: n(taken.state ?? 0) })
    : b
      ? t("answer.two", { a: areaName(a.area), x: n(a.value), b: areaName(b.area), y: n(b.value) })
      : t(a.value > 100 ? "answer.over" : a.value > 70 ? "answer.near" : "answer.under", { district: name, n: n(a.value) });

  const notSafe = blocks.some((x) => x.parts.some((p) => p.kind !== "safe" && p.n > 0));
  const special = ({ mumbai: "mumbai", "new-delhi": "delhi", kolkata: "kolkata" } as const)[district];

  return (
    <ModulePage>
      <PageHeader title="" description={answer} />

      <FactStack>
        <FactPair>
          {taken.here.length > 0 && (
            <PictureCard icon={Droplet} title={t("bar.title")}>
              <div style={{ display: "grid", gap: 24 }}>
                {taken.here.map((h) => (
                  <LimitBar key={h.area ?? "here"} value={h.value} limit={100} label={h.area ? areaName(h.area) : t("bar.taken")} text={t("litres", { n: n(h.value) })} top={top} limitText={t("bar.limit")} />
                ))}
              </div>
            </PictureCard>
          )}

          <CompareCard c={taken} state={state} district={district} title={t("compare")} icon={Scale} max={top} format={(v) => t("litres", { n: n(v) })} note={t("compareNote")} words={(v, names) => t(`verdict.${v}`, names)} />
        </FactPair>

        {blocks.some((x) => x.total > 0) && (
          <PictureCard icon={Layers} title={t("blocks.title")}>
            <div style={{ display: "grid", gap: 20 }}>
              {blocks.filter((x) => x.total > 0).map((x) => (
                <div key={x.area ?? "here"}>
                  <p className="ftp-body" style={{ margin: "0 0 8px" }}>{t("blocks.intro", { n: x.total, place: areaName(x.area as AreaKey | null) })}</p>
                  <ShareBar label={t("blocks.title")} parts={x.parts.map((p) => ({ key: p.kind, label: t(`blocks.${p.kind}`), value: p.n, text: f.number(p.n), color: COLOR[p.kind] }))} />
                </div>
              ))}
            </div>
            <p className="ftp-label" style={{ margin: "14px 0 0", fontWeight: 400 }}>{t("blocks.explain")}</p>
          </PictureCard>
        )}

        <SimpleWords title={t("why.title")}>{t("why.body")}</SimpleWords>
        <AskWhy base={base} questions={[...(notSafe ? [t("ask.q1", { district: name })] : []), t("ask.q2"), t("ask.q3")]} who={t("ask.who")} />
        <NextStep
          base={base}
          state={state}
          district={district}
          options={[
            { topic: "water", question: t("next.q"), action: t("next.a") },
            { topic: "jjm", question: t("nextTap.q"), action: t("nextTap.a") },
            { topic: "climate", question: t("nextRain.q"), action: t("nextRain.a") },
          ]}
        />
        <FactNotes notes={[t("notes.estimate"), t("notes.areas"), ...(special ? [t(`notes.${special}`)] : [])]} sources={[{ source, what: t("source"), when: t("when") }]} />
        <PageActions locale={locale} district={district} moduleSlug="groundwater" compare={false} shareText={a && !b ? t("share", { district: name, n: n(a.value) }) : answer} />
      </FactStack>
    </ModulePage>
  );
}
