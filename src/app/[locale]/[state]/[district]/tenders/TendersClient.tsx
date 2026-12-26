/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Tenders — what a district's government bodies are buying.
//
//   header   the answer: how many tenders are open, when the next one closes
//   buyers   which government bodies are buying, as bars
//   list     one row per tender, first to close first; a row opens its page
//   portals  where the list comes from and what it leaves out
//   guides   how to bid, how tenders work
//
// A district without tenders in our list shows no list, search or filter:
// only the line under the title, the official portals and the guides.
// Data: /api/tenders/<district> (tenderList in src/lib/page-queries.ts).
"use client";

import { use, useState } from "react";
import { Building2, ClipboardCheck, Flag, ListOrdered } from "lucide-react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { CardGrid, ModulePage, PageHeader, Section, Chips, LoadingShell, ErrorBlock, EmptyState, ToolbarButton } from "@/components/district/ui";
import { ChartCard, CompareBars } from "@/components/district/visuals";
import TopicNext, { TopicWhy } from "@/components/facts/TopicNext";
import { PageActions } from "@/components/district/page-kit";
import { SearchBox } from "@/components/services-2/kit";
import { CARD_COLS, LinkCard } from "@/components/services-2/cards";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import TenderDisclaimer from "@/components/tenders/TenderDisclaimer";
import TenderPortals from "@/components/tenders/TenderPortals";
import TenderRows from "@/components/tenders/TenderRows";
import { useMoney } from "@/components/money/useMoney";
import { useDistrictName, useFormat, useModuleText, usePlaceText } from "@/i18n/client";
import { apiQuery } from "@/lib/api-client";
import { downloadCSV } from "@/lib/csv";
import { tenderList, tendersUrl } from "@/lib/page-queries";
import { tenderSourcesFor } from "@/lib/constants/tender-portals";
import { statedValue } from "@/lib/tenders/view";

interface AccessResponse {
  tendersActive: boolean;
  stateName?: string;
}

/** A longer list than this also gets a search box. */
const SEARCH_FROM = 10;
/** This many of the biggest buyers are drawn. */
const BUYERS = 6;
/** The collector runs daily; older than this the page says how old the list is. */
const MAX_AGE_DAYS = 7;

const num = (c: React.ReactNode) => <strong className="ftp-num">{c}</strong>;

export default function TendersPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state: stateSlug, district: districtSlug } = use(params);
  const districtName = useDistrictName(stateSlug, districtSlug);
  const t = useTranslations("page_tenders");
  const mt = useModuleText();
  const place = usePlaceText();
  const f = useFormat();
  const m = useMoney();
  const [tab, setTab] = useState<"open" | "closed">("open");
  const [search, setSearch] = useState("");

  // Open only where the collector reads the district (tender-portals.ts).
  const access = useQuery(apiQuery<AccessResponse>(tendersUrl(districtSlug, "access")));
  const collected = access.data?.tendersActive === true;
  const live = useQuery({ ...apiQuery(tenderList(districtSlug)), staleTime: 0 }); // which bids are open changes by the minute
  const closed = useQuery({ ...apiQuery(tenderList(districtSlug, "ARCHIVE")), enabled: collected });
  const q = search.trim();
  const found = useQuery({
    ...apiQuery(tenderList(districtSlug, tab === "open" ? "LIVE" : "ARCHIVE", q)),
    enabled: collected && q !== "",
    placeholderData: keepPreviousData,
  });

  const openRows = live.data?.tenders ?? [];
  const openCount = live.data?.total ?? 0;
  const closedCount = closed.data?.total ?? 0;
  const shown = q ? found.data : tab === "open" ? live.data : closed.data;
  const hasList = collected && (openCount > 0 || closedCount > 0);
  const base = `/${locale}/${stateSlug}/${districtSlug}/tenders`;
  const stateName = place.state(stateSlug, access.data?.stateName ?? "");
  const value = openCount === openRows.length ? statedValue(openRows) : null;
  const checked = openRows.reduce<string | null>((max, x) => (x.lastCheckedAt && (!max || x.lastCheckedAt > max) ? x.lastCheckedAt : max), null);
  const marked = openRows.some((x) => x.redFlags.length > 0);

  // Who is buying: only when the whole list is here, and more than one body buys.
  const byBuyer = new Map<string, number>();
  for (const x of openRows) byBuyer.set(x.authority.name, (byBuyer.get(x.authority.name) ?? 0) + 1);
  const buyers = openCount === openRows.length && byBuyer.size > 1 ? [...byBuyer].sort((a, b) => b[1] - a[1]).slice(0, BUYERS) : [];

  // The websites named on the page: only central ones, or the state's own too.
  const portals = tenderSourcesFor(stateSlug, districtSlug);
  const centralOnly = portals.length > 0 && portals.every((p) => p.kind === "central");

  const next = openRows[0] && {
    n: openCount,
    district: districtName,
    date: f.date(openRows[0].bidSubmissionEnd, { day: "numeric", month: "short", year: "numeric" }),
  };
  const answer = !hasList ? (access.isLoading ? undefined : t(centralOnly ? "answer.notListed" : "answer.notListedPortals", { district: districtName })) : !next ? (
    t("answer.none", { district: districtName })
  ) : (
    <>
      {t.rich("answer.open", { ...next, num })}
      {value && <> {t("answer.value", { n: value.n, value: m.short(value.sum) })}</>}
    </>
  );

  /** The list as it is on the page: open or closed, and what was searched for. */
  const onCsv = () =>
    downloadCSV(
      (shown?.tenders ?? []).map((x) => ({
        title: x.title,
        authority: x.authority.name,
        category: x.category?.name,
        estimated_value_inr: x.estimatedValueInr,
        status: x.status,
        bids_close: x.bidSubmissionEnd,
        last_checked: x.lastCheckedAt,
        page: `${window.location.origin}${base}/${x.id}`,
      })),
      `${districtSlug}-tenders.csv`,
    );

  return (
    <ModuleErrorBoundary moduleName={mt.label("tenders")}>
      <ModulePage>
        <PageHeader
          title={mt.label("tenders")}
          description={answer}
          freshness={hasList && checked ? { asOf: checked, maxAgeDays: MAX_AGE_DAYS } : undefined}
          source={hasList ? { label: t("sourceLabel") } : undefined}
        />

        {(access.isLoading || (collected && live.isLoading)) && <LoadingShell rows={3} />}
        {collected && live.error && <ErrorBlock message={t("list.error")} />}

        {hasList && buyers.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <ChartCard icon={Building2} title={t("buyers")}>
              <CompareBars label={t("buyers")} rows={buyers.map(([name, n]) => ({ label: <span lang="en">{name}</span>, value: n, text: f.number(n), light: false }))} />
            </ChartCard>
          </div>
        )}

        {hasList && (
          <section aria-label={t("list.title")}>
            <div style={{ display: "grid", gap: 12, marginBottom: 12 }}>
              {openCount > 0 && closedCount > 0 && (
                <Chips
                  label={t("list.statusAria")}
                  value={tab}
                  onChange={(v) => setTab(v as "open" | "closed")}
                  items={[
                    { value: "open", label: t("list.open"), count: openCount },
                    { value: "closed", label: t("list.closed"), count: closedCount },
                  ]}
                />
              )}
              {(tab === "open" ? openCount : closedCount) > SEARCH_FROM && (
                <SearchBox id="tender-search" label={t("list.search")} value={search} onChange={setSearch} />
              )}
            </div>
            {shown && shown.tenders.length === 0 && (
              <EmptyState title={t("list.empty")} action={<ToolbarButton onClick={() => setSearch("")}>{t("list.clear")}</ToolbarButton>} />
            )}
            {shown && shown.tenders.length > 0 && <TenderRows key={`${tab}${q}`} tenders={shown.tenders} base={base} label={t("list.title")} closed={tab === "closed" || openCount === 0} />}
            {shown && shown.total > shown.tenders.length && (
              <p className="ftp-body" style={{ marginTop: 12, color: "var(--ftp-text-2)" }}>{t("list.first", { shown: shown.tenders.length, total: shown.total })}</p>
            )}
          </section>
        )}

        {access.data && <TenderPortals stateSlug={stateSlug} stateName={stateName} districtSlug={districtSlug} districtName={districtName} covered={hasList} />}

        <TopicWhy locale={locale} state={stateSlug} district={districtSlug} why={{ q: t("why.q"), a: t("why.a") }} />

        <Section title={t("guides.title")}>
          <CardGrid cols={CARD_COLS}>
            <LinkCard href={`${base}/how-it-works`} icon={ListOrdered} title={t("guides.how")} hint={t("guides.read")} />
            <LinkCard href={`${base}/apply-guide`} icon={ClipboardCheck} title={t("guides.apply")} hint={t("guides.read")} />
            {marked && <LinkCard href={`${base}/transparency`} icon={Flag} title={t("guides.transparency")} hint={t("guides.read")} />}
          </CardGrid>
        </Section>

        {hasList && <TenderDisclaimer href={`${base}/disclaimer`} />}

        <TopicNext locale={locale} state={stateSlug} district={districtSlug} topic="tenders" />

        <div style={{ marginTop: 24 }}>
          <PageActions locale={locale} district={districtSlug} moduleSlug="tenders" shareText={hasList && next ? t.markup("answer.open", { ...next, num: (c) => c }) : t("share", { district: districtName })} compare={hasList} onCsv={shown && shown.tenders.length > 0 ? onCsv : undefined} />
        </div>
      </ModulePage>
    </ModuleErrorBoundary>
  );
}
