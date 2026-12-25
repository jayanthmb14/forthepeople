/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Leaders & officers as cards and lists.
//    pickKeyPeople  whom most citizens need first: the Collector / DC, the
//                   SP or Police Commissioner, the minister in charge, the
//                   MP(s) and the MLA for the district headquarters seat
//                   (rules: src/lib/leader-roles.ts)
//    LeaderCard     initials, job, name and party on a card
//    LeaderRow      the same as one row of a list; both open the LeaderSheet
//    sortOfficers   officers by department, administration first
// Names, roles, parties and constituencies are records, shown as stored.
// Party colour appears only as a small dot beside the party's name.
"use client";

import { useTranslations } from "next-intl";
import type { Leader } from "@/hooks/useRealtimeData";
import type { Person } from "@/lib/leader-people";
import { Initials, PersonCard } from "@/components/district/ui";
import { Row } from "@/components/services-2/rows";
import { getPartyColor, partyName } from "@/lib/constants/party-colors";
import { useFormat } from "@/i18n/client";
import { scriptLang } from "@/lib/utils/script-lang";
import {
  isCollectorRole,
  isHeadquartersMla,
  isInChargeMinisterRole,
  isMpRole,
  isPoliceCommissionerRole,
  isSPRole,
} from "@/lib/leader-roles";
import { RoleName, isPlaceholderName, roleParts, seatText } from "./leader-shared";

/** The key people, in the order citizens look for them. */
export function pickKeyPeople(people: Person<Leader>[], district: string): Leader[] {
  const picks: Leader[] = [
    ...people.filter((l) => isCollectorRole(l.role)),
    ...people.filter((l) => isSPRole(l.role)),
    ...people.filter((l) => isPoliceCommissionerRole(l.role)),
    ...people.filter((l) => isInChargeMinisterRole(l.role) || isInChargeMinisterRole(l.also?.role ?? "")),
    ...people.filter((l) => isMpRole(l.role)),
    ...people.filter((l) => isHeadquartersMla(l, district)),
  ];
  return picks.filter((l, i) => picks.findIndex((x) => x.id === l.id) === i && !isPlaceholderName(l.name));
}

/** Department order for officers: administration, police, development, health, education, city. */
const DEPT_RULES: RegExp[] = [
  /collector|deputy commissioner(?! of police)|magistrate|tahsildar|assistant commissioner(?! of police)|revenue|sub-divisional|\bias\b/i,
  /police|\bsp\b|\bdysp\b|\bips\b|\bssp\b/i,
  /zilla|panchayat|\bceo\b|development|rural/i,
  /health|medical|hospital|\bdho\b/i,
  /education|school|\bddpi\b|\bdeo\b/i,
  /mayor|municipal|corporation|city/i,
];
function deptRank(role: string): number {
  const i = DEPT_RULES.findIndex((re) => re.test(role));
  return i === -1 ? DEPT_RULES.length : i;
}
/** Officers by department; the order inside a department stays as it was. */
export function sortOfficers<T extends { role: string }>(officers: readonly T[]): T[] {
  return [...officers].sort((a, b) => deptRank(a.role) - deptRank(b.role));
}

/** A party's name, with its colour as a small dot. */
export function PartyName({ party }: { party: string }) {
  const name = partyName(party);
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
      <span aria-hidden style={{ width: 8, height: 8, borderRadius: "50%", background: getPartyColor(name).border, flexShrink: 0 }} />
      {name}
    </span>
  );
}

/** What a card or a row says about a person. */
function useLeaderText(l: Person<Leader>, district: string) {
  const t = useTranslations("page_leadership");
  const f = useFormat();
  const role = roleParts(l, t, f.locale, district);
  // "MLA, Srirangapatna" already names the seat.
  const seat = seatText(l.constituency);
  const seatName = seat?.replace(/\s*\(.*$/, "");
  const showSeat = Boolean(seat && seatName && !role.some((p) => p.text.includes(seatName)));
  const local = l.nameLocal && !isPlaceholderName(l.name) && l.nameLocal !== l.name ? l.nameLocal : null;
  return { role, local, party: l.party?.trim() || null, extra: [showSeat ? seat : null, isHeadquartersMla(l, district) ? t("hqBadge") : null].filter(Boolean).join(" · ") };
}

type LeaderProps = { l: Person<Leader>; district: string; onOpen: (l: Leader) => void };

export function LeaderCard({ l, district, onOpen }: LeaderProps) {
  const { role, local, party, extra } = useLeaderText(l, district);
  return (
    <PersonCard
      name={l.name}
      role={<RoleName parts={role} />}
      line={
        <>
          {local && <span lang={scriptLang(local)} style={{ display: "block" }}>{local}</span>}
          {extra && <span style={{ display: "block" }}>{extra}</span>}
          {party && <PartyName party={party} />}
        </>
      }
      onOpen={() => onOpen(l)}
    />
  );
}

export function LeaderRow({ l, district, onOpen }: LeaderProps) {
  const { role, local, party, extra } = useLeaderText(l, district);
  return (
    <Row
      media={<Initials name={l.name} size={36} />}
      title={
        <>
          {l.name}
          {local && <span lang={scriptLang(local)} style={{ fontWeight: 400, color: "var(--ftp-text-2)" }}>{" · "}{local}</span>}
        </>
      }
      sub={
        <>
          <RoleName parts={role} />
          {extra && ` · ${extra}`}
        </>
      }
      aside={party ? <PartyName party={party} /> : undefined}
      onOpen={() => onOpen(l)}
    />
  );
}
