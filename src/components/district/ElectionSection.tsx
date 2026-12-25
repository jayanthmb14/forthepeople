/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The elections of the Elections page: one card per election, soonest first,
// each opening a sheet with every date we hold, why it is due, who runs it
// and the sources. The rows come from src/lib/election-rows.ts, which pairs
// the checked "due by" list with the calendar in the database, so an
// election is named once. A date is shown only when the law or an official
// source fixes it; otherwise "not yet announced", never a guessed day.
//
// Also exports the helpers the Leadership page and the overview banner use:
// findActiveElection (polling within 30 days, either side) and
// findNextElection (the nearest one still ahead).
//
// Text: "page_elections" namespace. A calendar row's label, body and note are
// reference data and are shown as stored.
"use client";

import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { Building2, ExternalLink, Landmark, Trees, University, Vote, type LucideIcon } from "lucide-react";
import { CardGrid, IconChip, Section, ToolbarButton } from "@/components/district/ui";
import { DetailList, DetailSheet } from "@/components/district/DetailSheet";
import { useClientNow } from "@/hooks/useClientNow";
import { TapPicture } from "@/components/district/pictures";
import s from "@/components/district/pictures.module.css";
import { CountdownBar } from "@/components/district/visuals";
import { useFormat } from "@/i18n/client";
import type { ElectionRow } from "@/lib/election-rows";
import type { NextElectionItem, NextElectionLevel } from "@/lib/next-elections";

interface PollingPhase {
  phase: number;
  date: string;
}
export interface ElectionEvent {
  id: string;
  type: string;
  label: string;
  state: string | null;
  district: string | null;
  lastHeld: string | null;
  pollingDate: string | null;
  pollingPhases: PollingPhase[] | null;
  resultDate: string | null;
  nextExpected: string | null;
  termYears: number;
  totalSeats: number | null;
  body: string;
  note: string | null;
  source: string | null;
  isActive: boolean;
}

/** Where a voter checks their name and booth (Election Commission of India). */
export const ELECTORAL_SEARCH_URL = "https://electoralsearch.eci.gov.in/";

function validDate(iso: string | null | undefined): iso is string {
  return Boolean(iso) && !Number.isNaN(new Date(iso as string).getTime());
}

/** Whole days from `now` (useClientNow) to the date (negative = past). */
export function daysUntil(iso: string | null | undefined, now: number): number | null {
  if (!validDate(iso)) return null;
  return Math.round((new Date(iso).getTime() - now) / 86_400_000);
}

const DAY_MS = 86_400_000;
const IST_MS = 5.5 * 3_600_000;
/** Midnight in India on the day of `now`: the same on a server and in any browser. */
const startOfDayIST = (now: number) => Math.floor((now + IST_MS) / DAY_MS) * DAY_MS - IST_MS;

type EventRow = ElectionRow<ElectionEvent>;

/** The words for a row: its name, and when it is due. */
export function useElectionText() {
  const t = useTranslations("page_elections");
  const f = useFormat();
  // "May 2028", or just "2031" when only the year is fixed.
  const dueWhen = (item: NextElectionItem) =>
    item.due ? (item.due.month ? f.date(new Date(Date.UTC(item.due.year, item.due.month - 1, 1)), { month: "long", year: "numeric" }) : String(item.due.year)) : "";
  const name = (r: EventRow) => (r.item ? t(`next.items.${r.item.id}.name`) : r.event?.label ?? "");
  const when = (r: EventRow, nowMs: number): string => {
    if (r.event?.pollingDate) {
      const past = nowMs > 0 && new Date(r.event.pollingDate).getTime() < nowMs - 86_400_000;
      return t(past ? "calendar.heldOn" : "calendar.pollingOn", { date: f.date(r.event.pollingDate, { day: "numeric", month: "short", year: "numeric" }) });
    }
    if (r.item) return t(`next.kinds.${r.item.kind}`, { when: dueWhen(r.item) });
    if (r.event?.nextExpected) return t("calendar.expectedAbout", { date: f.date(r.event.nextExpected, { month: "long", year: "numeric" }) });
    return t("next.kinds.notAnnounced");
  };
  return { t, f, name, when };
}

function ElectionSheet({ row, onClose }: { row: EventRow | null; onClose: () => void }) {
  const { t, f, name, when } = useElectionText();
  const now = useClientNow();
  if (!row) return null;
  const e = row.event;
  const full = (iso: string | null | undefined) => (validDate(iso) ? f.date(iso, { day: "numeric", month: "long", year: "numeric" }) : null);
  const monthYear = (iso: string | null | undefined) => (validDate(iso) ? f.date(iso, { month: "long", year: "numeric" }) : null);
  const days = daysUntil(e?.pollingDate, now);
  const phases = e?.pollingPhases && e.pollingPhases.length > 1 ? e.pollingPhases.filter((p) => full(p.date)) : null;
  const notice = e?.source && /^https?:\/\//.test(e.source) ? e.source : null;
  const sources = [...(row.item?.sources ?? []), ...(notice ? [{ label: t("calendar.officialNotice"), href: notice }] : [])];
  return (
    <DetailSheet
      open
      onClose={onClose}
      title={name(row)}
      subtitle={[row.item ? t(`next.levels.${row.item.level}`) : null, when(row, now)].filter(Boolean).join(" · ")}
      footer={<ToolbarButton icon={ExternalLink} href={ELECTORAL_SEARCH_URL} external>{t("calendar.checkName")}</ToolbarButton>}
    >
      {row.item && <p className="ftp-body">{t(`next.items.${row.item.id}.note`)}</p>}
      <DetailList
        rows={[
          { label: t("calendar.polling"), value: full(e?.pollingDate) },
          { label: t("calendar.phases"), value: phases && phases.length > 0 ? phases.map((p) => t("calendar.phaseOn", { n: p.phase, date: full(p.date) ?? "" })).join(", ") : null },
          { label: t("calendar.results"), value: full(e?.resultDate) },
          { label: t("calendar.lastHeld"), value: monthYear(e?.lastHeld) },
          { label: t("calendar.nextExpected"), value: !row.item && !e?.pollingDate && e?.nextExpected ? t("calendar.about", { date: monthYear(e.nextExpected) ?? "" }) : null },
          { label: t("calendar.seatsLabel"), value: e?.totalSeats ? f.number(e.totalSeats) : null },
          { label: t("calendar.runBy"), value: e?.body },
          { label: t("calendar.term"), value: e?.termYears ? t("calendar.termYears", { n: e.termYears }) : null },
          { label: t("calendar.note"), value: e?.note },
        ]}
      />
      {!row.item && !e?.pollingDate && e?.nextExpected && <p className="ftp-body">{t("calendar.expectedHint")}</p>}
      {days != null && days >= 0 && days <= 14 && <p className="ftp-body">{t("calendar.liveNote")}</p>}
      {sources.length > 0 && (
        <div>
          <p className="ftp-label">{t("next.sources")}</p>
          <ul style={{ listStyle: "none", margin: "4px 0 0", padding: 0 }}>
            {sources.map((x) => (
              <li key={x.href}>
                <a href={x.href} target="_blank" rel="noopener noreferrer" className="ftp-source" style={{ display: "inline-flex", alignItems: "center", minHeight: 44 }}>
                  {x.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </DetailSheet>
  );
}

/** Parliament, state assembly, city council, village and district councils. */
const LEVEL_ICON: Record<NextElectionLevel, LucideIcon> = { lokSabha: Landmark, assembly: University, urban: Building2, rural: Trees };

/** One card per election, with the way from the last poll to the next as a bar, and its sheet. */
export default function ElectionSection({ rows, title }: { rows: EventRow[]; title: string }) {
  const { t, f, name, when } = useElectionText();
  const now = useClientNow();
  const [open, setOpen] = useState<EventRow | null>(null);
  const close = useCallback(() => setOpen(null), []);
  if (rows.length === 0) return null;
  return (
    <Section title={title}>
      <CardGrid cols="repeat(auto-fit, minmax(min(280px, 100%), 1fr))">
        {rows.map((r) => {
          const last = validDate(r.event?.lastHeld) ? r.event?.lastHeld : null;
          return (
            <TapPicture
              key={r.key}
              media={<IconChip icon={r.item ? LEVEL_ICON[r.item.level] : Vote} size={40} />}
              title={name(r)}
              local={r.item ? t(`next.levels.${r.item.level}`) : r.event?.body}
              onOpen={() => setOpen(r)}
            >
              {last && r.at !== null && r.at > now ? (
                <CountdownBar
                  start={last}
                  target={new Date(r.at)}
                  label={<span className={s.sentence}>{when(r, now)}</span>}
                  sub={`${t("calendar.lastHeld")}: ${f.date(last, { month: "long", year: "numeric" })}`}
                />
              ) : (
                <strong className={`ftp-body ${s.sentence}`} style={{ fontWeight: 600 }}>{when(r, now)}</strong>
              )}
            </TapPicture>
          );
        })}
      </CardGrid>
      <p className="ftp-body ftp-prose" style={{ marginTop: 12, color: "var(--ftp-text-2)" }}>{t("next.trust")}</p>
      <ElectionSheet row={open} onClose={close} />
    </Section>
  );
}

/**
 * The nearest election within 30 days of today (either side), or null.
 * The Leadership page uses it to warn that party links may change.
 */
export function findActiveElection(events: ElectionEvent[] | undefined, today: number): ElectionEvent | null {
  if (!events) return null;
  const candidates = events.filter((e) => {
    if (!validDate(e.pollingDate)) return false;
    return Math.abs(new Date(e.pollingDate).getTime() - today) <= 30 * 86_400_000;
  });
  candidates.sort(
    (a, b) => Math.abs(new Date(a.pollingDate!).getTime() - today) - Math.abs(new Date(b.pollingDate!).getTime() - today),
  );
  return candidates[0] ?? null;
}

/**
 * The next election still ahead for this district's voters: national rows
 * and the state's statewide rows (or rows for this district). Exact polling
 * dates count first; otherwise the "next expected" month. Null when the
 * calendar has nothing ahead.
 */
export function findNextElection(
  events: ElectionEvent[] | undefined,
  stateSlug: string,
  districtSlug: string | undefined,
  now: number,
): ElectionEvent | null {
  if (!events) return null;
  const startOfToday = startOfDayIST(now);
  const ahead = events
    .filter((e) => (e.state === null || e.state === stateSlug) && (!e.district || !districtSlug || e.district === districtSlug))
    .map((e) => ({ e, at: validDate(e.pollingDate) ? new Date(e.pollingDate).getTime() : validDate(e.nextExpected) ? new Date(e.nextExpected).getTime() : NaN }))
    .filter((x) => Number.isFinite(x.at) && x.at >= startOfToday)
    .sort((a, b) => a.at - b.at);
  return ahead[0]?.e ?? null;
}
