/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Farm & soil: what should I do in my field this week, and how is the soil?
//   one sentence → crop advice, newest first → how the soil is, as one bar →
//   soil reports by village →
//   who to ask (always shown: it is the answer where we hold no reports).
// Data: useSoil() → soil reports and KVK / ICAR crop advisories.
"use client";

import { use, useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { Bug, CloudRain, Droplets, FileCheck, FlaskConical, MapPin, Phone, Sprout, type LucideIcon } from "lucide-react";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import { CardGrid, ErrorBlock, IconChip, LoadingShell, ModulePage, PageHeader, PictureCard, Pill, Section, useShowAll } from "@/components/district/ui";
import { ShareBar } from "@/components/district/pictures";
import { cropIcon } from "@/components/land-water/crop-icon";
import { AdvisorySheet, KCC_NUMBER, SHC_URL, SoilSheet } from "@/components/land-water/FarmSheets";
import TopicNext, { TopicWhy } from "@/components/facts/TopicNext";
import PageEnd from "@/components/services-1/PageEnd";
import { CARD_COLS, LinkCard, PhoneCard } from "@/components/services-2/cards";
import { Row, Rows } from "@/components/services-2/rows";
import { useSoil } from "@/hooks/useRealtimeData";
import { useDistrictName, useFormat, useModuleText } from "@/i18n/client";
import { advisoryTopic, mostOftenLow, phBand, type AdvisoryTopic } from "@/lib/civic/soil";

/** What a piece of advice is about, as a picture. */
const TOPIC_ICON: Record<AdvisoryTopic, LucideIcon> = { pest: Bug, weather: CloudRain, nutrients: FlaskConical, water: Droplets, sowing: Sprout };

const FIRST_SHOWN = 8;

/** "Pest" from "PEST": a category we do not know is shown as sent, in sentence case. */
function sentenceCase(s: string): string {
  const x = s.trim().toLowerCase();
  return x ? x[0].toUpperCase() + x.slice(1) : x;
}

function FarmPageInner({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const t = useTranslations("page_farm");
  const f = useFormat();
  const mt = useModuleText();
  const districtName = useDistrictName(state, district);
  const { data, isLoading, error } = useSoil(district, state);
  const [open, setOpen] = useState<string | null>(null);
  const closeSheet = useCallback(() => setOpen(null), []);

  const soil = data?.data?.soil ?? [];
  const advice = (data?.data?.advisories ?? []).filter((a) => a.active).sort((a, b) => b.weekOf.localeCompare(a.weekOf));
  const adviceList = useShowAll(advice, FIRST_SHOWN);
  const soilList = useShowAll(soil, FIRST_SHOWN);

  const day = (iso: string) => f.date(iso, { day: "numeric", month: "short", year: "numeric" });
  const topicLabel = (category: string) => {
    const topic = advisoryTopic(category);
    return topic ? t(`topic.${topic}`) : sentenceCase(category);
  };
  const topicIcon = (category: string) => {
    const topic = advisoryTopic(category);
    return topic ? TOPIC_ICON[topic] : undefined;
  };
  const bold = (c: React.ReactNode) => <strong>{c}</strong>;

  const readings = soil.flatMap((s) => (s.pH === null || s.pH === undefined ? [] : [s.pH]));
  const low = mostOftenLow(soil);
  const tested = soil.reduce<string | null>((m, s) => (s.testedAt && (!m || s.testedAt > m) ? s.testedAt : m), null);
  const newest = [advice[0]?.weekOf, tested].filter((d): d is string => Boolean(d)).sort().at(-1) ?? null;

  const openAdvice = advice.find((a) => a.id === open);
  const openSoil = soil.find((s) => s.id === open);

  return (
    <ModulePage>
      <PageHeader
        title={mt.label("farm")}
        description={
          isLoading ? undefined : advice.length === 0 && soil.length === 0 ? (
            t("answerNone")
          ) : (
            <>
              {advice.length > 0 &&
                t.rich("answerAdvice", {
                  b: bold,
                  n: advice.length,
                  crops: new Set(advice.map((a) => a.crop.trim().toLowerCase())).size,
                  date: day(advice[0].weekOf),
                })}{" "}
              {readings.length > 0 &&
                t.rich("answerSoil", { b: bold, total: readings.length })}
            </>
          )
        }
        freshness={newest ? { asOf: newest } : undefined}
        source={soil.length > 0 ? { label: t("shcLabel"), href: SHC_URL } : undefined}
      />

      {isLoading && <LoadingShell rows={4} />}
      {error && <ErrorBlock />}

      {advice.length > 0 && (
        <Section title={t("advisoriesTitle")}>
          <Rows label={t("advisoriesTitle")}>
            {adviceList.rows.map((a) => (
              <Row
                key={a.id}
                longTitle
                media={<IconChip icon={cropIcon(a.crop)} size={36} />}
                title={a.crop}
                sub={t("weekOf", { date: day(a.weekOf) })}
                aside={<Pill tone="brand" icon={topicIcon(a.category)}>{topicLabel(a.category)}</Pill>}
                onOpen={() => setOpen(a.id)}
              />
            ))}
          </Rows>
          {adviceList.button}
        </Section>
      )}

      {soil.length > 0 && (
        <Section title={t("soilTitle")}>
          {readings.length > 0 && (
            <div style={{ marginBottom: 12 }}>
              <PictureCard icon={FlaskConical} title={t("bandsTitle")}>
                <ShareBar
                  label={t("bandsTitle")}
                  parts={(["neutral", "acidic", "alkaline"] as const).map((k, i) => {
                    const count = readings.filter((ph) => phBand(ph) === k).length;
                    return { key: k, label: t(`band.${k}`), value: count, text: f.number(count), tone: (["main", "light", "stopped"] as const)[i] };
                  })}
                />
                {low && (
                  <p className="ftp-body ftp-prose" style={{ marginTop: 12 }}>
                    {t.rich("nutrientsSimple", { b: bold, nutrient: t(`nutrient.${low.key}`), n: low.low, total: low.rated })}
                  </p>
                )}
              </PictureCard>
            </div>
          )}
          <Rows label={t("soilTitle")}>
            {soilList.rows.map((s) => (
              <Row
                key={s.id}
                media={<IconChip icon={MapPin} size={36} />}
                title={s.villageName ?? t("villageUnnamed")}
                sub={s.testedAt ? t("testedOn", { date: day(s.testedAt) }) : undefined}
                aside={
                  s.pH === null || s.pH === undefined
                    ? undefined
                    : (
                      <Pill tone={phBand(s.pH) === "neutral" ? "live" : "warn"} icon={null}>
                        {t(`band.${phBand(s.pH)}`)} · {t("phAside", { ph: f.number(s.pH, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) })}
                      </Pill>
                    )
                }
                onOpen={() => setOpen(s.id)}
              />
            ))}
          </Rows>
          {soilList.button}
        </Section>
      )}

      <Section title={t("helpTitle")}>
        <CardGrid cols={CARD_COLS}>
          <PhoneCard icon={Phone} name={t("kccName")} when={t("kccSub")} number={KCC_NUMBER} hint={t("tapToCall")} ariaLabel={t("callKcc")} />
          <LinkCard icon={FileCheck} title={t("shcLabel")} sub={t("shcSub")} hint={t("openSite")} href={SHC_URL} />
        </CardGrid>
      </Section>

      <TopicWhy locale={locale} state={state} district={district} why={{ q: t("why.q"), a: t("why.a") }} />
      <TopicNext locale={locale} state={state} district={district} topic="farm" />
      <PageEnd
        module="farm"
        locale={locale}
        state={state}
        district={district}
        shareText={
          advice.length + soil.length > 0 ? t("share", { district: districtName, advisories: advice.length, villages: soil.length }) : undefined
        }
      />

      {openAdvice && <AdvisorySheet advisory={openAdvice} locale={locale} topicLabel={topicLabel} onClose={closeSheet} />}
      {openSoil && <SoilSheet soil={openSoil} onClose={closeSheet} />}
    </ModulePage>
  );
}

export default function FarmPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const mt = useModuleText();
  return (
    <ModuleErrorBoundary moduleName={mt.label("farm")}>
      <FarmPageInner params={params} />
    </ModuleErrorBoundary>
  );
}
