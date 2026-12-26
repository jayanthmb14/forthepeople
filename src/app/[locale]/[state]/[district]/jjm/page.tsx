/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Water connections (Jal Jeevan Mission) — how many village homes have a tap.
//
//   header   the answer: how many of every ten (or hundred) homes have a tap,
//            and about how many still wait
//   picture  those homes, and the homes with a tap and without one
//   list     only when villages are on record: the fewest taps first; a row
//            opens a sheet with its water test and its source
//
// The dashboard gives one total per district, so most pages are the picture
// and the link to the reader's own village. Cities that the mission does not
// serve name their water board instead. Area names and test results stay as
// published. Words live in "page_jjm".
"use client";

import { use, useState } from "react";
import { useTranslations } from "next-intl";
import { Droplets, House, MapPin } from "lucide-react";
import { useJJM, useTaluks } from "@/hooks/useRealtimeData";
import type { JJMStatus } from "@/hooks/useRealtimeData";
import { ModulePage, PageHeader, Section, LoadingShell, ErrorBlock, EmptyState, IconChip, PictureCard, useShowAll } from "@/components/district/ui";
import { CompareBars, Pictogram } from "@/components/district/visuals";
import { DetailSheet, DetailList } from "@/components/district/DetailSheet";
import AIInsightCard from "@/components/common/AIInsightCard";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import { SearchBox } from "@/components/services-2/kit";
import { Row, Rows } from "@/components/services-2/rows";
import { Pair } from "@/components/services-1/pictures";
import NotCollected, { useNotCollected } from "@/components/district/NotCollected";
import TopicNext, { TopicWhy } from "@/components/facts/TopicNext";
import PageEnd from "@/components/services-1/PageEnd";
import { matches, usePlaceName } from "@/components/services-1/kit";
import { getStateConfig } from "@/lib/constants/state-config";
import { useDistrictName, useFormat, useModuleText } from "@/i18n/client";
import { tapShare } from "@/components/land-water/tap-share";

const EJALSHAKTI = { label: "eJalShakti", href: "https://ejalshakti.gov.in" };

/** A longer list than this also gets a search box. */
const SEARCH_FROM = 10;

const num = (c: React.ReactNode) => <strong className="ftp-num">{c}</strong>;

function JJMPageInner({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const t = useTranslations("page_jjm");
  const f = useFormat();
  const mt = useModuleText();
  const place = usePlaceName();
  const districtName = useDistrictName(state, district);
  const { missing, why } = useNotCollected("jjm", state, district);
  const { data, isLoading, error } = useJJM(district, state);
  const { data: talukData } = useTaluks(district, state);
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const rows = data?.data ?? [];
  // The district total (JJM dashboard) is the answer; areas are listed under it.
  const total = rows.find((v) => v.level === "district") ?? null;
  const areas = rows.filter((v) => v.level !== "district").sort((a, c) => a.coveragePct - c.coveragePct);
  const homes = total ? total.totalHouseholds : areas.reduce((s, v) => s + v.totalHouseholds, 0);
  const taps = total ? total.tapConnections : areas.reduce((s, v) => s + v.tapConnections, 0);
  const waiting = Math.max(0, homes - taps);
  // "N of every 10", or "of every 100" when tenths would round to 10 (or 0) untruly.
  const share = tapShare(taps, homes);
  // "About 21,000 homes": two figures are enough in a sentence; the picture has the full count.
  const rounded = waiting >= 1000 ? Number(waiting.toPrecision(2)) : waiting;
  // Newest update across all rows (ISO strings sort correctly as text).
  const asOf = rows.reduce<string | null>((m, v) => (!m || v.updatedAt > m ? v.updatedAt : m), null);

  const talukName = (id?: string | null) => {
    const tk = id ? talukData?.data?.find((x) => x.id === id) : undefined;
    return tk ? place(tk.name, tk.nameLocal).text : null;
  };
  const nameOf = (v: JJMStatus) => v.villageName ?? t("list.unknownArea");
  const pct = (n: number) => f.number(n / 100, { style: "percent", maximumFractionDigits: 0 });
  const list = useShowAll(areas.filter((v) => matches(query, v.villageName, talukName(v.talukId))), 8);
  const open = areas.find((v) => v.id === openId) ?? null;

  // Urban districts where the mission does not apply: point to the water board.
  const sc = getStateConfig(state, district);
  const board = sc && !sc.jjmApplicable && sc.waterBoard ? sc.waterBoard : null;
  const none = !isLoading && !error && rows.length === 0;

  const answer =
    none && board
      ? t("urban.body", { district: districtName, board })
      : homes > 0
        ? (
          <>
            {t.rich(total ? "answer.district" : "answer.areas", { per: share.per, n: f.number(share.n), district: districtName, num })}
            {waiting > 0 && <> {t.rich("answer.waiting", { n: waiting, homes: f.number(rounded), num })}</>}
          </>
        )
        : missing
          ? why
          : undefined;

  return (
    <ModulePage>
      <PageHeader
        about={missing ? null : undefined}
        title={mt.label("jjm")}
        description={answer}
        freshness={asOf ? { asOf, thresholdHours: 24 * 7 } : undefined}
        source={rows.length > 0 ? { label: EJALSHAKTI.label } : undefined}
      />

      {isLoading && <LoadingShell rows={4} />}
      {error && <ErrorBlock />}

      {none && board && (
        <EmptyState icon={Droplets} title={t("urban.title")} body={t("urban.contact", { board, body: sc?.municipalBody ?? t("urban.fallbackBody") })} />
      )}

      {missing && none && <NotCollected topic="jjm" state={state} district={district} />}

      {homes > 0 && (
        <PictureCard icon={House} title={t("picture.title", { per: share.per })}>
          <Pair
            picture={
              // The same share as in the words. Five in a row, so ten homes read as ten at a glance; a hundred are small squares.
              <div style={{ width: share.per === 10 ? 242 : 300, maxWidth: "100%" }}>
                <Pictogram filled={share.n} total={share.per} icon={House} size={32} label={t("picture.all", { homes: f.number(homes) })} />
              </div>
            }
          >
            <CompareBars
              max={homes}
              label={t("picture.title", { per: share.per })}
              rows={[
                { label: t("sheet.taps"), value: taps, text: `${f.number(taps)} (${f.number(taps / homes, { style: "percent", maximumFractionDigits: 1 })})` },
                { label: t("picture.waiting"), value: waiting, text: f.number(waiting) },
              ]}
            />
          </Pair>
        </PictureCard>
      )}

      {waiting > 0 && <TopicWhy locale={locale} state={state} district={district} why={{ q: t("why.q"), a: t("why.a") }} />}

      {rows.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <Rows>
            <Row media={<IconChip icon={MapPin} size={36} />} title={t("village")} href={EJALSHAKTI.href} />
          </Rows>
        </div>
      )}

      {areas.length > 0 && (
        <Section title={t("list.title")}>
          {areas.length > SEARCH_FROM && (
            <div style={{ marginBottom: 12 }}>
              <SearchBox id="jjm-search" label={t("list.searchLabel")} value={query} onChange={setQuery} />
            </div>
          )}
          {list.rows.length === 0 ? (
            <EmptyState title={t("list.noMatch", { query })} body={t("list.noMatchBody")} />
          ) : (
            <Rows label={t("list.title")}>
              {list.rows.map((v) => (
                <Row
                  key={v.id}
                  media={<IconChip icon={v.coveragePct >= 100 ? Droplets : House} size={36} />}
                  title={nameOf(v)}
                  titleLang={place(nameOf(v)).lang}
                  sub={[talukName(v.talukId), t("list.tapsOfHomes", { taps: f.number(v.tapConnections), homes: f.number(v.totalHouseholds) })].filter(Boolean).join(" · ")}
                  aside={<strong className="ftp-num">{pct(v.coveragePct)}</strong>}
                  onOpen={() => setOpenId(v.id)}
                />
              ))}
            </Rows>
          )}
          {list.button}
        </Section>
      )}

      {rows.length > 0 && (
        <>
          <div style={{ marginTop: 24 }}>
            <AIInsightCard module="jjm" district={district} />
          </div>
          <TopicNext locale={locale} state={state} district={district} topic="jjm" />
          <PageEnd
            module="jjm"
            locale={locale}
            state={state}
            district={district}
            shareText={t("share", { district: districtName, taps: f.number(taps), homes: f.number(homes) })}
          />
        </>
      )}

      <DetailSheet
        open={open !== null}
        onClose={() => setOpenId(null)}
        icon={Droplets}
        title={open ? nameOf(open) : ""}
        titleLang={open ? place(nameOf(open)).lang : undefined}
        subtitle={open ? talukName(open.talukId) : undefined}
      >
        {open && (
          <DetailList
            rows={[
              { label: t("sheet.homes"), value: f.number(open.totalHouseholds) },
              { label: t("sheet.taps"), value: `${f.number(open.tapConnections)} (${pct(open.coveragePct)})` },
              { label: t("sheet.test"), value: open.waterQualityResult || t(open.waterQualityTested ? "quality.other" : "quality.untested") },
              { label: t("sheet.updated"), value: f.date(open.updatedAt, { day: "numeric", month: "short", year: "numeric" }) },
              { label: t("sheet.source"), value: open.source },
            ]}
          />
        )}
      </DetailSheet>
    </ModulePage>
  );
}

export default function JJMPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const mt = useModuleText();
  return (
    <ModuleErrorBoundary moduleName={mt.label("jjm")}>
      <JJMPageInner params={params} />
    </ModuleErrorBoundary>
  );
}
