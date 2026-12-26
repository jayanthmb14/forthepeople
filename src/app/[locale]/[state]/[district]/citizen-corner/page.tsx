/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Helplines & your rights: whom do I call, and what are my rights?
//   title and "call 112" → the numbers as cards, grouped by need; a card
//   calls the number → why to keep the complaint number → the rights as cards; one opens in a sheet with 3
//   steps, the law and the links → this month's tips, only when there are any → news.
//
// Tips come from /api/ai/citizen-tips (written by AI, and marked so); they
// are shown as written.
"use client";

import { use, useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { Lightbulb, Scale } from "lucide-react";
import { CardGrid, IconChip, ModulePage, PageHeader, Section, useShowAll } from "@/components/district/ui";
import { HELPLINE_ICON, KINDS, KIND_ICON, RIGHT_ICON, RightSheet, getHelplines, getRights, tipIcon, type Right } from "@/components/district/civic/CitizenParts";
import { LevelTitle, TapPicture } from "@/components/district/pictures";
import { PhoneCard } from "@/components/services-2/cards";
import { Row, Rows } from "@/components/services-2/rows";
import TopicNext, { TopicWhy } from "@/components/facts/TopicNext";
import PageEnd from "@/components/services-1/PageEnd";
import { useFormat, useModuleText } from "@/i18n/client";
import { apiQuery } from "@/lib/api-client";
import { citizenTipsUrl } from "@/lib/page-queries";

interface CitizenTip {
  category: string;
  title: string;
  description: string;
}

/** Three in a row, or four when that leaves no hole; two on a phone, one on the narrowest. */
const colsFor = (n: number) => `repeat(auto-fill, minmax(max(150px, min(${n % 4 === 0 ? 240 : 300}px, 40vw)), 1fr))`;

/** Tips shown before "Show all". */
const TIPS_SHOWN = 5;

export default function CitizenCornerPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const t = useTranslations("page_citizen-corner");
  const mt = useModuleText();
  const f = useFormat();
  const { data: tipsData } = useQuery(
    apiQuery<{ tips?: CitizenTip[]; month?: number | null; year?: number | null }>(citizenTipsUrl(state, district)),
  );
  const [right, setRight] = useState<Right | null>(null);
  const closeRight = useCallback(() => setRight(null), []);

  const helplines = getHelplines(state);
  const rights = getRights(state, district);
  const tips = useShowAll(tipsData?.tips ?? [], TIPS_SHOWN);
  // Mid-month date so the IST month is right in every time zone.
  const period =
    tipsData?.month && tipsData.year ? f.date(Date.UTC(tipsData.year, tipsData.month - 1, 15), { month: "long", year: "numeric" }) : null;

  return (
    <ModulePage>
      <PageHeader title={mt.label("citizen-corner")} description={t.rich("answer", { b: (c) => <strong>{c}</strong> })} />

      {KINDS.map((kind) => (
        <Section key={kind} title={<LevelTitle icon={KIND_ICON[kind]}>{t(`kinds.${kind}`)}</LevelTitle>}>
          <CardGrid cols={colsFor(helplines.filter((h) => h.kind === kind).length)}>
            {helplines
              .filter((h) => h.kind === kind)
              .map((h) => {
                const name = t(`helplines.${h.key}.name`);
                return (
                  <PhoneCard
                    pair
                    key={h.key}
                    icon={HELPLINE_ICON[h.key]}
                    name={name}
                    number={h.number}
                    when={t(`helplines.${h.key}.when`)}
                    hint={t("tapToCall")}
                    ariaLabel={t("callAria", { name, number: h.number })}
                  />
                );
              })}
          </CardGrid>
          {kind !== "care" && (
            <p className="ftp-body ftp-prose" style={{ marginTop: 12, color: "var(--ftp-text-2)" }}>{t(kind === "emergency" ? "sayEmergency" : "sayOther")}</p>
          )}
        </Section>
      ))}

      <TopicWhy locale={locale} state={state} district={district} why={{ q: t("why.q"), a: t("why.a") }} />

      <Section title={<LevelTitle icon={Scale}>{t("rightsTitle")}</LevelTitle>}>
        <CardGrid cols={colsFor(rights.length)}>
          {rights.map((r) => (
            <TapPicture key={r.id} media={<IconChip icon={RIGHT_ICON[r.id]} size={40} />} title={t(`rights.${r.id}.title`)} onOpen={() => setRight(r)}>
              <span className="ftp-body" style={{ color: "var(--ftp-text-2)" }}>{t(`rights.${r.id}.desc`, { body: r.body ?? "" })}</span>
            </TapPicture>
          ))}
        </CardGrid>
      </Section>

      {tips.rows.length > 0 && (
        <Section title={<LevelTitle icon={Lightbulb}>{t("tipsTitle")}</LevelTitle>}>
          <p className="ftp-body" style={{ marginBottom: 12, color: "var(--ftp-text-2)" }}>
            {period && <>{t("tipsFor", { period })}. </>}
            {t("tipsNote")}
          </p>
          <Rows label={t("tipsTitle")}>
            {tips.rows.map((tip) => (
              <Row key={tip.title} media={<IconChip icon={tipIcon(tip.category)} size={36} />} title={tip.title} titleLang="en" sub={tip.description} subLang="en" />
            ))}
          </Rows>
          {tips.button}
        </Section>
      )}

      <TopicNext locale={locale} state={state} district={district} topic="citizen-corner" />
      <PageEnd module="citizen-corner" locale={locale} state={state} district={district} />

      <RightSheet r={right} onClose={closeRight} base={`/${locale}/${state}/${district}`} />
    </ModulePage>
  );
}
