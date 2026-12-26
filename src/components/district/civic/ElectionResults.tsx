/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// General election results on the Elections page, for districts whose every
// row was checked against ECI (ELECTION_RESULTS_VERIFIED in
// src/lib/data-filters.ts; the API sends none for the others).
//
// One election at a time: the seats by party as a bar, the turnout as ten
// people, then one row per constituency; a tap opens the votes. A seat that changed
// later (src/lib/civic/seat-changes.ts) says so in its row, and the page
// points to Leaders for today's members. Party colour marks
// the party's part of the bar and a small dot beside its name.
"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Armchair, User, Users } from "lucide-react";
import type { ElectionResult } from "@/hooks/useRealtimeData";
import { Chips, Initials, PictureCard, Section, useShowAll } from "@/components/district/ui";
import { ShareBar } from "@/components/district/pictures";
import { Pictogram } from "@/components/district/visuals";
import { DetailList, DetailSheet } from "@/components/district/DetailSheet";
import { PartyName } from "@/components/district/civic/LeaderDirectory";
import { Row, Rows } from "@/components/services-2/rows";
import { electionGroups, resultSource, seatName } from "@/lib/civic/election-results";
import { SEAT_CHANGES_CHECKED, seatChange, type SeatChange } from "@/lib/civic/seat-changes";
import { getPartyColor, inkOn } from "@/lib/constants/party-colors";
import { useFormat } from "@/i18n/client";
import { townName } from "@/i18n/town-name";

export function ElectionResults({ results, state, district, leadersHref }: { results: ElectionResult[]; state: string; district: string; leadersHref: string }) {
  const t = useTranslations("page_elections");
  const f = useFormat();
  const groups = electionGroups(results);
  const [chosen, setChosen] = useState<string | null>(null);
  const [open, setOpen] = useState<ElectionResult | null>(null);
  const group = groups.find((g) => g.key === chosen) ?? groups[0];
  const list = useShowAll(group?.rows ?? []);
  if (!group) return null;

  const electionName = (g: { key: string; type: string; year: number }) => t("electionName", { type: t.has(`types.${g.key}`) ? t(`types.${g.key}`) : g.type, year: String(g.year) });
  const pctText = (v: number) => f.number(v / 100, { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const votes = (party: string | null | undefined, name: string | null | undefined, n: number | null | undefined) =>
    name ? [name, party, n ? t("votes", { n: f.number(n) }) : null].filter(Boolean).join(" · ") : null;
  const change = (c: SeatChange) =>
    t(`changed.${c.kind}`, {
      name: c.name,
      party: c.party ?? "",
      when: f.date(c.date, { day: c.date.length > 7 ? "numeric" : undefined, month: "long", year: "numeric" }),
    });
  const sources = [...new Set(group.rows.map((r) => r.source))].map(resultSource);
  const openChange = open && seatChange(district, open);
  const openSeat = open && seatName(open.constituency);
  const margin = open ? open.margin ?? (open.runnerUpVotes ? open.winnerVotes - open.runnerUpVotes : 0) : 0;

  return (
    <Section title={t("results")}>
      <p className="ftp-body ftp-prose" style={{ marginBottom: 12 }}>
        {t("resultsNote")} <Link href={leadersHref} className="ftp-source">{t("resultsLeaders")}</Link>
      </p>
      {groups.length > 1 && (
        <div style={{ marginBottom: 12 }}>
          <Chips
            label={t("chipsLabel")}
            value={group.key}
            onChange={setChosen}
            items={groups.map((g) => ({ value: g.key, label: electionName(g) }))}
          />
        </div>
      )}
      <div className="ftp-picture-row" style={{ marginBottom: 12 }}>
        {group.rows.length > 1 && (
          <PictureCard icon={Armchair} title={t("seatsTitle")}>
            <ShareBar label={t("seatsTitle")} parts={group.parties.map((p) => ({ key: p.party, label: p.party, value: p.n, text: f.number(p.n), color: getPartyColor(p.party).border, ink: inkOn(getPartyColor(p.party).border) }))} />
          </PictureCard>
        )}
        {group.turnout !== null && (
          <PictureCard icon={Users} title={t("turnout")}>
            <Pictogram icon={User} size={16} filled={group.turnout / 10} label={t("simple", { pct: Math.round(group.turnout), count: group.rows.length, election: electionName(group) })} />
          </PictureCard>
        )}
      </div>
      <Rows label={electionName(group)}>
        {list.rows.map((r) => {
          const c = seatChange(district, r);
          return (
            <Row
              key={r.id}
              media={<Initials name={r.winnerName} size={36} />}
              title={townName(seatName(r.constituency).name, state, district, f.locale)}
              sub={
                <>
                  {r.winnerName}
                  {c && <strong style={{ display: "block", color: "var(--ftp-text)" }}>{change(c)}</strong>}
                </>
              }
              aside={<PartyName party={r.winnerParty} />}
              onOpen={() => setOpen(r)}
            />
          );
        })}
      </Rows>
      {list.button}
      {sources.map((s) => (
        <p key={s.label} className="ftp-body" style={{ marginTop: 12, color: "var(--ftp-text-2)" }}>
          {t.rich(s.read ? "resultSourceRead" : "resultSource", {
            label: s.label,
            date: s.read ? f.date(s.read, { day: "numeric", month: "long", year: "numeric" }) : "",
            link: (c) => (s.href ? <a href={s.href} target="_blank" rel="noopener noreferrer" className="ftp-source">{c}</a> : c),
          })}
        </p>
      ))}
      <DetailSheet open={!!open} onClose={() => setOpen(null)} title={openSeat?.name ?? ""} subtitle={open ? electionName(group) : undefined}>
        {open && (
          <>
            {openChange && (
              <p className="ftp-body" style={{ marginBottom: 12 }}>
                <strong>{change(openChange)}</strong>{" "}
                {t("changedSource", { source: openChange.source, date: f.date(SEAT_CHANGES_CHECKED, { day: "numeric", month: "long", year: "numeric" }) })}
              </p>
            )}
            <DetailList
              rows={[
                { label: t("covers"), value: openSeat?.covers ?? null },
                { label: t("winner"), value: votes(open.winnerParty, open.winnerName, open.winnerVotes) },
                { label: t("runnerUp"), value: votes(open.runnerUpParty, open.runnerUpName, open.runnerUpVotes) },
                { label: t("margin"), value: margin > 0 ? t("votes", { n: f.number(margin) }) : null },
                { label: t("turnout"), value: open.turnoutPct ? pctText(open.turnoutPct) : null },
              ]}
            />
          </>
        )}
      </DetailSheet>
    </Section>
  );
}
