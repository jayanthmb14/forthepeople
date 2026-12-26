/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Elections (design v6): "When do I vote next, and how?"
//
//    PageHeader (the answer: the next election with a known date, and how
//    many have none yet) → every election for these voters, one row each, a
//    tap opens the dates and sources → how to vote, in four steps, and the
//    helpline → polling booths, when we hold any → general election results,
//    or why they are not shown → AI insight → news → Share / CSV.
//
//  Data: /api/data/election-events (calendar), src/lib/next-elections.ts (the
//  checked "due by" list) and /api/data/elections (booths, and
//  results of the districts re-checked against ECI; the page says so for others).
//  Text: "page_elections" namespace. Dates and numbers go through useFormat().
"use client";

import { use, useCallback, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { MapPin, Phone, Search } from "lucide-react";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import AIInsightCard from "@/components/common/AIInsightCard";
import ModuleNews from "@/components/district/ModuleNews";
import { useElections } from "@/hooks/useRealtimeData";
import type { PollingBooth } from "@/hooks/useRealtimeData";
import { Card, EmptyState, ErrorBlock, IconChip, LoadingShell, ModulePage, PageHeader, PrimaryButton, Section, ToolbarButton, useShowAll } from "@/components/district/ui";
import { HowItWorks } from "@/components/district/visuals";
import { DetailList, DetailSheet } from "@/components/district/DetailSheet";
import TopicNext, { TopicWhy } from "@/components/facts/TopicNext";
import { PageActions, useClientNow } from "@/components/district/page-kit";
import { PhoneRow, Row, Rows } from "@/components/services-2/rows";
import { downloadCSV } from "@/lib/csv";
import ElectionSection, { ELECTORAL_SEARCH_URL, daysUntil, useElectionText, type ElectionEvent } from "@/components/district/ElectionSection";
import { ElectionResults } from "@/components/district/civic/ElectionResults";
import { districtElections } from "@/lib/election-rows";
import { NEXT_ELECTIONS_CHECKED } from "@/lib/next-elections";
import { useDistrictName, useFormat, useModuleText } from "@/i18n/client";
import { apiQuery } from "@/lib/api-client";
import { electionEventsUrl } from "@/lib/page-queries";

/** The "due by" list is checked by hand; older than this, the header says how old. */
const CHECK_MAX_AGE_DAYS = 180;
const ECI = { label: "ECI", href: "https://eci.gov.in" };
/** Official ECI services named in "How voting works". */
const VOTERS_PORTAL_URL = "https://voters.eci.gov.in/";
/** The Election Commission's national voter helpline. */
const VOTER_HELPLINE = "1950";

type Booth = PollingBooth & { taluk?: string | null; latitude?: number | null; longitude?: number | null };

function mapsUrl(b: Booth, districtName: string): string {
  if (typeof b.latitude === "number" && typeof b.longitude === "number") {
    return `https://www.google.com/maps/dir/?api=1&destination=${b.latitude},${b.longitude}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([b.name, b.location, districtName].filter(Boolean).join(", "))}`;
}

/** A rich-text tag renderer for an official link inside a sentence. */
function extLink(href: string) {
  return function ExtLink(c: React.ReactNode) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className="ftp-source">
        {c}
      </a>
    );
  };
}

function BoothSheet({ booth, onClose, districtName }: { booth: Booth | null; onClose: () => void; districtName: string }) {
  const t = useTranslations("page_elections");
  const f = useFormat();
  if (!booth) return null;
  const hasPoint = typeof booth.latitude === "number" && typeof booth.longitude === "number";
  return (
    <DetailSheet
      open
      onClose={onClose}
      title={booth.name}
      subtitle={t("booth.number", { n: booth.boothNumber })}
      footer={
        <>
          <PrimaryButton icon={MapPin} href={mapsUrl(booth, districtName)} external>
            {hasPoint ? t("booth.directions") : t("booth.findOnMap")}
          </PrimaryButton>
          <ToolbarButton icon={Search} href={ELECTORAL_SEARCH_URL} external>
            {t("calendar.checkName")}
          </ToolbarButton>
        </>
      }
    >
      <DetailList
        rows={[
          { label: t("colLocation"), value: booth.location },
          { label: t("colConstituency"), value: booth.constituency },
          { label: t("booth.taluk"), value: booth.taluk ?? null },
          { label: t("colVoters"), value: booth.totalVoters != null ? f.number(booth.totalVoters) : null },
        ]}
      />
      <p className="ftp-body">{t("booth.hint")}</p>
    </DetailSheet>
  );
}

function ElectionsPageInner({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const t = useTranslations("page_elections");
  const mt = useModuleText();
  const f = useFormat();
  const districtName = useDistrictName(state, district);
  const { data, isLoading, error } = useElections(district, state);
  const { data: calendar, isLoading: calendarLoading } = useQuery<{ data: ElectionEvent[] }>({
    ...apiQuery<{ data: ElectionEvent[] }>(electionEventsUrl(state)),
  });
  const [booth, setBooth] = useState<Booth | null>(null);
  const closeBooth = useCallback(() => setBooth(null), []);
  const now = useClientNow();
  const words = useElectionText();

  const results = data?.data?.results ?? [];
  // The API holds results back until they are checked against ECI.
  const withheld = Boolean((data?.data as { resultsWithheld?: boolean } | undefined)?.resultsWithheld);
  const booths = (data?.data?.booths ?? []) as Booth[];
  const boothList = useShowAll(booths);
  const events = useMemo(() => (calendar?.data ?? []).filter((e) => !e.district || e.district === district), [calendar, district]);
  const { rows, next } = useMemo(() => districtElections(state, district, events, now), [state, district, events, now]);

  // The answer: the next election with a known date, and those that may come first.
  const days = now > 0 && next?.event?.pollingDate ? daysUntil(next.event.pollingDate, now) : null;
  const undated = rows.filter((r) => r.at === null && r.item?.kind === "notAnnounced").map(words.name);
  const answer = calendarLoading
    ? undefined
    : [
        next
          ? days !== null
            ? t("answer.day", { name: districtName, election: words.name(next), n: Math.max(0, days) })
            : t("answer.due", { name: districtName, election: words.name(next), when: words.month(next) })
          : t("answer.none", { name: districtName }),
        next && undated.length > 0 ? t("answer.undated", { n: undated.length, election: new Intl.ListFormat(f.intl).format(undated) }) : null,
      ].filter(Boolean).join(" ");

  // CSV = the calendar on screen (results and booths have their own sheets).
  const onCsv = () =>
    downloadCSV(
      events.map((e) => ({
        election: e.label,
        type: e.type,
        polling_date: e.pollingDate ?? "",
        result_date: e.resultDate ?? "",
        last_held: e.lastHeld ?? "",
        next_expected: e.nextExpected ?? "",
        seats: e.totalSeats ?? "",
        body: e.body,
        source: e.source ?? "",
      })),
      `${district}-elections.csv`,
    );

  return (
    <ModulePage>
      <PageHeader
        title={mt.label("elections")}
        description={answer}
        freshness={rows.some((r) => r.item) ? { asOf: `${NEXT_ELECTIONS_CHECKED}T12:00:00+05:30`, maxAgeDays: CHECK_MAX_AGE_DAYS } : undefined}
        source={ECI}
      />

      {calendarLoading ? <LoadingShell rows={3} /> : <ElectionSection rows={rows} title={t("next.title", { name: districtName })} />}
      {rows.length > 0 && <TopicWhy locale={locale} state={state} district={district} why={{ q: t("why.q"), a: t("why.a") }} />}

      <Section title={t("how.title")}>
        <Card>
          <HowItWorks
            steps={[
              { title: t("how.register"), body: t.rich("how.registerBody", { link: extLink(VOTERS_PORTAL_URL) }) },
              { title: t("how.check"), body: t.rich("how.checkBody", { link: extLink(ELECTORAL_SEARCH_URL) }) },
              { title: t("how.booth"), body: t("how.boothBody") },
              { title: t("how.vote"), body: t("how.voteBody") },
            ]}
          />
        </Card>
        <div style={{ marginTop: 12 }}>
          <Rows>
            <PhoneRow media={<IconChip icon={Phone} size={36} />} name={t("how.helplineName")} sub={t("how.helplineSub")} number={VOTER_HELPLINE} ariaLabel={t("how.helplineAria", { number: VOTER_HELPLINE })} />
          </Rows>
        </div>
      </Section>

      {booths.length > 0 && (
        <Section title={t("boothsTitle", { n: f.number(booths.length) })}>
          <Rows label={t("boothsTitle", { n: f.number(booths.length) })}>
            {boothList.rows.map((b) => (
              <Row
                key={b.id}
                media={<IconChip icon={MapPin} size={36} />}
                title={b.name}
                sub={[t("booth.number", { n: b.boothNumber }), b.location, b.constituency].filter(Boolean).join(" · ")}
                onOpen={() => setBooth(b)}
              />
            ))}
          </Rows>
          {boothList.button}
        </Section>
      )}

      {/* Results: withheld on purpose for a district until every number is checked against ECI. */}
      {isLoading && <LoadingShell rows={2} />}
      {error && <ErrorBlock />}
      {withheld && (
        <Section title={t("results")}>
          <p className="ftp-body ftp-prose">{t("withheldBody")}</p>
        </Section>
      )}
      {!isLoading && !error && !withheld && <ElectionResults results={results} state={state} district={district} leadersHref={`/${locale}/${state}/${district}/leadership`} />}
      {!isLoading && !error && !withheld && results.length === 0 && booths.length === 0 && (
        <div style={{ marginTop: 16 }}>
          <EmptyState title={t("emptyTitle")} body={t("emptyBody")} />
        </div>
      )}

      <TopicNext locale={locale} state={state} district={district} topic="elections" />

      <ModuleNews district={district} state={state} locale={locale} module="elections" />

      <AIInsightCard module="elections" district={district} />

      <PageActions locale={locale} district={district} moduleSlug="elections" shareText={answer} onCsv={events.length > 0 ? onCsv : undefined} />

      <BoothSheet booth={booth} onClose={closeBooth} districtName={districtName} />
    </ModulePage>
  );
}

export default function ElectionsPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const mt = useModuleText();
  return (
    <ModuleErrorBoundary moduleName={mt.label("elections")}>
      <ElectionsPageInner params={params} />
    </ModuleErrorBoundary>
  );
}
