/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Leaders & officers as plain lists (design v6).
//    pickKeyPeople  whom most citizens need first: the Collector / DC, the
//                   SP or Police Commissioner, the minister in charge, the
//                   MP(s) and the MLA for the district headquarters seat
//                   (rules: src/lib/leader-roles.ts)
//    LeaderRow      name, job and party; opens the LeaderSheet
//    sortOfficers   officers by department, administration first
// Names, roles, parties and constituencies are records, shown as stored.
// Party colour appears only as a small dot beside the party's name.
"use client";

import { useTranslations } from "next-intl";
import type { Leader } from "@/hooks/useRealtimeData";
import type { Person } from "@/lib/leader-people";
import { Row } from "@/components/services-2/rows";
import { getPartyColor } from "@/lib/constants/party-colors";
import { useFormat } from "@/i18n/client";
import { scriptLang } from "@/lib/utils/script-lang";
import {
  isCollectorRole,
  isHeadquartersMla,
  isInChargeMinisterRole,
  isPoliceCommissionerRole,
  isSPRole,
} from "@/lib/leader-roles";
import { isPlaceholderName, roleText, seatText } from "./leader-shared";

const isMP = (l: Leader) => /\bmp\b|member of parliament/i.test(l.role);

/** The key people, in the order citizens look for them. */
export function pickKeyPeople(people: Person<Leader>[], district: string): Leader[] {
  const picks: Leader[] = [
    ...people.filter((l) => isCollectorRole(l.role)),
    ...people.filter((l) => isSPRole(l.role)),
    ...people.filter((l) => isPoliceCommissionerRole(l.role)),
    ...people.filter((l) => isInChargeMinisterRole(l.role) || isInChargeMinisterRole(l.also?.role ?? "")),
    ...people.filter(isMP),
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
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
      <span aria-hidden style={{ width: 8, height: 8, borderRadius: "50%", background: getPartyColor(party).border, flexShrink: 0 }} />
      {party}
    </span>
  );
}

export function LeaderRow({ l, district, onOpen }: { l: Person<Leader>; district: string; onOpen: (l: Leader) => void }) {
  const t = useTranslations("page_leadership");
  const f = useFormat();
  const role = roleText(l, f.locale);
  // "MLA, Srirangapatna" already names the seat.
  const seat = seatText(l.constituency);
  const seatName = seat?.replace(/\s*\(.*$/, "");
  const showSeat = seat && seatName && !role.text.includes(seatName);
  const local = l.nameLocal && !isPlaceholderName(l.name) && l.nameLocal !== l.name ? l.nameLocal : null;
  return (
    <Row
      title={
        <>
          {l.name}
          {local && <span lang={scriptLang(local)} style={{ fontWeight: 400, color: "var(--ftp-text-2)" }}>{" · "}{local}</span>}
        </>
      }
      sub={
        <>
          <span lang={role.lang}>{role.text}</span>
          {showSeat && ` · ${seat}`}
          {isHeadquartersMla(l, district) && ` · ${t("hqBadge")}`}
        </>
      }
      aside={l.party?.trim() ? <PartyName party={l.party.trim()} /> : undefined}
      onOpen={() => onOpen(l)}
    />
  );
}
