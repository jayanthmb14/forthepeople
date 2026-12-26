/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Leaders & officers: "Who runs my district?"
//
//    PageHeader (the answer: who heads the administration, how many you
//    vote for) → a card per person, by level: district officers, people you
//    vote for, the state, with the people most citizens need first → the
//    other levels, one closed list each → a note on how far to trust the
//    names → next election → news. A card opens LeaderSheet: the job in plain words, party, since when,
//    office contact when stored, how the record was checked, and the
//    latest news that names the person.
//
//  Data: /api/data/leaders (rows guessed from news are never served),
//  grouped by the Leader.tier column; nothing about who sits where is
//  hard-coded. Text: "page_leadership" namespace. Names, roles, parties
//  and constituencies are records and are shown as stored (the local-script
//  role replaces the English one when it is in the reader's language).
"use client";

import { partyName } from "@/lib/constants/party-colors";
import { use, useCallback, useState } from "react";
import type React from "react";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Clock, Vote } from "lucide-react";
import { LeaderCard, LeaderRow, PartyName, pickKeyPeople, sortOfficers } from "@/components/district/civic/LeaderDirectory";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import AIInsightCard from "@/components/common/AIInsightCard";
import ModuleNews from "@/components/district/ModuleNews";
import { useLeaders } from "@/hooks/useRealtimeData";
import type { Leader } from "@/hooks/useRealtimeData";
import { CardGrid, EmptyState, ErrorBlock, IconChip, LoadingShell, ModulePage, PageHeader, Section, useShowAll } from "@/components/district/ui";
import { CalmNote } from "@/components/district/calm-parts";
import { LevelTitle } from "@/components/district/pictures";
import TopicNext from "@/components/facts/TopicNext";
import { PageActions } from "@/components/district/page-kit";
import { Row, RowFold, Rows } from "@/components/services-2/rows";
import { downloadCSV } from "@/lib/csv";
import { LeaderSheet } from "@/components/district/civic/LeaderSheet";
import { orderTiers, roleText, tierMeta } from "@/components/district/civic/leader-shared";
import { isCollectorRole, isHeadquartersMla } from "@/lib/leader-roles";
import { onePerPerson } from "@/lib/leader-people";
import { ladderTier } from "@/lib/civic/leader-level";
import { useClientNow } from "@/hooks/useClientNow";
import { findActiveElection, useElectionText, type ElectionEvent } from "@/components/district/ElectionSection";
import { districtElections, type ElectionRow } from "@/lib/election-rows";
import { useFormat, useModuleText } from "@/i18n/client";
import { leaderSourceSummary } from "@/lib/government-checks";
import { apiQuery } from "@/lib/api-client";
import { electionEventsUrl } from "@/lib/page-queries";

/**
 * The source for the page header: the outlets the
 * shown records actually cite (Leader.source), most cited first — e.g.
 * "Wikipedia, IndiaVotes +12". Sept 2026 audit: the pill used to say "ECI"
 * although no record cites the Election Commission. No link: the records
 * cite many pages.
 */
function recordsSource(rows: Leader[]): { label: string } | undefined {
  const outlets = leaderSourceSummary(rows.map((l) => l.source));
  if (outlets.length === 0) return undefined;
  const top = outlets.slice(0, 2).map((o) => o.name).join(", ");
  return { label: outlets.length > 2 ? `${top} +${outlets.length - 2}` : top };
}

/** Cards within a level: President before PM, Governor before CM, MP before MLAs. */
const ROLE_ORDER: RegExp[] = [
  /^president\b/i,
  /^prime minister/i,
  /^governor/i,
  /^chief minister/i,
  /^deputy chief minister/i,
  /^minister in charge of|^minister for/i,
  /\bunion minister\b|\bmp\b|member of parliament/i,
  /^district collector|deputy commissioner/i,
  /^superintendent of police|commissioner of police/i,
  /^ceo/i,
  /^mla\b|member of legislative/i,
  /^mayor/i,
  /^municipal commissioner/i,
];
function rank(role: string): number {
  for (let i = 0; i < ROLE_ORDER.length; i++) if (ROLE_ORDER[i].test(role)) return i;
  return ROLE_ORDER.length + 1;
}

/** A name that is only a role ("Prime Minister") is not a person. */
const ROLE_WORDS = /^(prime minister|president|governor|chief minister|minister|mla|mp|speaker|collector|commissioner|mayor|judge|officer|secretary|chairman|director)/i;

/** "due by May 2028" at the start of a line. */
const upperFirst = (text: string) => text.charAt(0).toLocaleUpperCase() + text.slice(1);

/** The next election, named and dated as on the Elections page, and the way there. */
function NextElectionRow({ row, href }: { row: ElectionRow<ElectionEvent>; href: string }) {
  const t = useTranslations("page_leadership");
  const words = useElectionText();
  const now = useClientNow();
  return (
    <Section title={t("next.title")}>
      <Rows>
        <Row media={<IconChip icon={Vote} size={36} />} title={words.name(row)} sub={`${upperFirst(words.when(row, now))} · ${t("next.link")}`} href={href} />
      </Rows>
    </Section>
  );
}

/** One level of government: its people as cards, the first six, then the rest on request. */
function Level({ tier, people, district, onOpen, children }: { tier: number; people: Leader[]; district: string; onOpen: (l: Leader) => void; children?: React.ReactNode }) {
  const t = useTranslations("page_leadership");
  const f = useFormat();
  const list = useShowAll(people, 6);
  const meta = tierMeta(tier, t);
  return (
    <Section title={<LevelTitle icon={meta.icon} count={f.number(people.length)}>{meta.label}</LevelTitle>}>
      <p className="ftp-body ftp-prose" style={{ marginBottom: 12, color: "var(--ftp-text-2)" }}>{meta.hint}</p>
      {children}
      <CardGrid cols="repeat(auto-fill, minmax(min(300px, 100%), 1fr))">
        {list.rows.map((l) => <LeaderCard key={l.id} l={l} district={district} onOpen={onOpen} />)}
      </CardGrid>
      {list.button}
    </Section>
  );
}

function LeadershipPageInner({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const t = useTranslations("page_leadership");
  const mt = useModuleText();
  const f = useFormat();
  const base = `/${locale}/${state}/${district}`;
  const { data, isLoading, error } = useLeaders(district, state);
  const leaders: Leader[] = data?.data ?? [];
  const [selected, setSelected] = useState<Leader | null>(null);
  const closeSheet = useCallback(() => setSelected(null), []);

  const { data: electionsData } = useQuery<{ data: ElectionEvent[] }>({
    ...apiQuery<{ data: ElectionEvent[] }>(electionEventsUrl(state)),
  });
  const now = useClientNow();
  const liveElection = findActiveElection(electionsData?.data, now);
  const nextElection = electionsData ? districtElections(state, district, electionsData.data, now).next : null;

  // One card per person, with both offices when someone holds two; rows
  // whose name is only a role are left out.
  const people = onePerPerson(leaders.filter((l) => !ROLE_WORDS.test(l.name.trim()) || (l.name.includes(" ") && l.name.split(/\s+/).length > 2)));

  // A judge is listed with the courts whatever tier the record carries.
  const byTier = people.reduce((acc: Record<number, Leader[]>, l) => {
    (acc[ladderTier(l)] ??= []).push(l);
    return acc;
  }, {});
  const tiers = orderTiers(Object.keys(byTier).map(Number));
  // The MLA for the district headquarters seat comes first among the MLAs.
  const hqFirst = (l: Leader) => (isHeadquartersMla(l, district) ? 0 : 1);
  for (const tier of tiers) byTier[tier].sort((a, b) => rank(a.role) - rank(b.role) || hqFirst(a) - hqFirst(b) || a.name.localeCompare(b.name));
  for (const tier of [3, 5]) if (byTier[tier]) byTier[tier] = sortOfficers(byTier[tier]);

  // Names are checked one by one: the header says the oldest check of the
  // people listed (as the overview does); each person's sheet has their own.
  const oldestCheck = people.map((l) => l.lastVerifiedAt).filter((d): d is string => Boolean(d)).sort()[0];
  // The MP and MLAs, wherever they are listed (a chief minister's row is with the state).
  const elected = people.filter((l) => l.tier === 4 || l.also?.tier === 4);
  const keyPeople = pickKeyPeople(people, district);
  // Mumbai's page covers two revenue districts, each with its own Collector.
  const heads = keyPeople.filter((l) => isCollectorRole(l.role)).map((l) => `${l.name} (${roleText(l, t, f.locale, district).replace(/ \((IAS|IPS)\)$/, "")})`);
  const answer =
    [
      heads.length > 0 ? t("answerHead", { m: heads.length, people: new Intl.ListFormat(f.intl).format(heads) }) : null,
      elected.length > 0 ? t("answerVote", { m: elected.length, n: f.number(people.length) }) : null,
    ].filter(Boolean).join(" ") || undefined;
  // The people of that section by party, as last reported: "INC 5, JD(S) 2".
  // Someone elected here who is listed higher up (a chief minister) is named under it.
  const parties = new Map<string, number>();
  const listedHigher = elected.filter((l) => ladderTier(l) !== 4);
  for (const l of byTier[4] ?? []) if (l.party?.trim()) parties.set(partyName(l.party), (parties.get(partyName(l.party)) ?? 0) + 1);
  const byParty = (byTier[4]?.length ?? 0) > 1 ? [...parties.entries()].sort((a, b) => b[1] - a[1]) : [];
  // The levels whom most citizens need first stand open as cards, the key people
  // at their start; the others are one closed list each. Nobody is shown twice.
  const isKey = (l: Leader) => keyPeople.some((k) => k.id === l.id);
  const openTiers = [3, 4, 2, 5, 1, 6].filter((tier) => byTier[tier]?.some(isKey));
  if (openTiers.length === 0 && tiers.length > 0) openTiers.push(tiers[0]);
  const closedTiers = tiers.filter((tier) => !openTiers.includes(tier));
  const keyFirst = (rows: Leader[]) => [...keyPeople.filter((k) => rows.some((l) => l.id === k.id)), ...rows.filter((l) => !isKey(l))];
  const resultDate =
    liveElection?.resultDate && !Number.isNaN(new Date(liveElection.resultDate).getTime())
      ? f.date(liveElection.resultDate, { day: "numeric", month: "long", year: "numeric" })
      : null;

  const onCsv = () =>
    downloadCSV(
      people.map((l) => ({
        level: tierMeta(ladderTier(l), t).label,
        name: l.name,
        role: [l.role, l.also?.role].filter(Boolean).join("; "),
        party: l.party ?? "",
        constituency: l.constituency ?? "",
        since: l.since ?? "",
        last_verified: l.lastVerifiedAt ?? "",
      })),
      `${district}-leadership.csv`,
    );

  return (
    <ModulePage>
      <PageHeader
        title={mt.label("leadership")}
        description={answer}
        source={recordsSource(people)}
      >
        {oldestCheck && (
          <span className="ftp-fact">
            <Clock size={14} aria-hidden />
            <span>{t("namesCheckedOn", { date: f.date(oldestCheck, { day: "numeric", month: "short", year: "numeric" }) })}</span>
          </span>
        )}
      </PageHeader>

      {liveElection && (
        <CalmNote icon={AlertTriangle} tone="warn" style={{ marginBottom: 16 }}>
          {t.rich(resultDate ? "electionAlertDate" : "electionAlert", {
            label: liveElection.label,
            date: resultDate ?? "",
            b: (c) => <strong>{c}</strong>,
          })}
        </CalmNote>
      )}

      {isLoading && <LoadingShell rows={4} />}
      {error && <ErrorBlock />}
      {!isLoading && !error && people.length === 0 && <EmptyState title={t("emptyTitle")} body={t("emptyBody")} />}

      {openTiers.map((tier) => (
        <Level key={tier} tier={tier} people={keyFirst(byTier[tier])} district={district} onOpen={setSelected}>
          {tier === 4 && byParty.length > 0 && (
            <p className="ftp-body" style={{ display: "flex", flexWrap: "wrap", gap: "2px 16px", marginBottom: 12 }}>
              <span>{t("partyLine")}</span>
              {byParty.map(([party, n]) => (
                <span key={party} style={{ display: "inline-flex", gap: 6 }}>
                  <PartyName party={party} /> <strong>{f.number(n)}</strong>
                </span>
              ))}
            </p>
          )}
          {tier === 4 && listedHigher.length > 0 && (
            <p className="ftp-body" style={{ marginBottom: 12 }}>
              {t("alsoElected", { people: new Intl.ListFormat(f.intl).format(listedHigher.map((l) => l.name)), level: tierMeta(ladderTier(listedHigher[0]), t).label })}
            </p>
          )}
        </Level>
      ))}
      {closedTiers.length > 0 && (
        <Section title={t("othersTitle")}>
          {closedTiers.map((tier) => {
            const meta = tierMeta(tier, t);
            return (
              <RowFold key={tier} title={<LevelTitle icon={meta.icon} count={f.number(byTier[tier].length)}>{meta.label}</LevelTitle>} note={meta.hint}>
                {byTier[tier].map((l) => <LeaderRow key={l.id} l={l} district={district} onOpen={setSelected} />)}
              </RowFold>
            );
          })}
        </Section>
      )}
      {people.length > 0 && <p className="ftp-body ftp-prose" style={{ marginTop: 16, color: "var(--ftp-text-2)" }}>{t("trustNote")}</p>}

      {nextElection && <NextElectionRow row={nextElection} href={`${base}/elections`} />}

      <TopicNext locale={locale} state={state} district={district} topic="leadership" />

      <ModuleNews district={district} state={state} locale={locale} module="leaders" />

      <AIInsightCard module="leaders" district={district} />

      <PageActions
        locale={locale}
        district={district}
        moduleSlug="leadership"
        shareText={answer}
        onCsv={people.length > 0 ? onCsv : undefined}
      />

      <LeaderSheet leader={selected} onClose={closeSheet} district={district} state={state} />
    </ModulePage>
  );
}

export default function LeadershipPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const mt = useModuleText();
  return (
    <ModuleErrorBoundary moduleName={mt.label("leadership")}>
      <LeadershipPageInner params={params} />
    </ModuleErrorBoundary>
  );
}
