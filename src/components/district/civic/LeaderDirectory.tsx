/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Leaders & officers as cards and lists.
//    pickKeyPeople  whom most citizens need first: the Collector / DC, the
//                   SP or Police Commissioner, the minister in charge, the
//                   MP(s) and the MLA for the district headquarters seat
//                   (rules: src/lib/leader-roles.ts)
//    LeaderCard     place, job, name and party on a card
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
import { rolePieces } from "@/lib/role-title";
import { townName } from "@/i18n/town-name";
import { RoleName, isPlaceholderName, roleParts, seatPlace } from "./leader-shared";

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
function useLeaderText(l: Person<Leader>, state: string, district: string) {
  const t = useTranslations("page_leadership");
  const f = useFormat();
  // Someone voters elected: the place first, as people look for it, then the
  // posts without it ("Maddur" · "MLA").
  const place = l.tier === 4 ? seatPlace(l.constituency) : null;
  const elected = place ? rolePieces(l.role, district).some((p) => p.post === "mla" || p.post === "mp") : false;
  const role = elected
    ? [
        ...rolePieces(l.role, district)
          .sort((a, b) => Number(b.post === "mla" || b.post === "mp") - Number(a.post === "mla" || a.post === "mp"))
          .map((p) => (p.post ? { text: t(`posts.${p.post}`) } : { text: p.text ?? "", lang: f.locale === "en" ? undefined : "en" })),
        ...(l.also ? roleParts(l.also, t, f.locale, district) : []),
      ]
    : roleParts(l, t, f.locale, district);
  const town = place && townName(place, state, district, f.locale);
  const showSeat = Boolean(!elected && place && !role.some((p) => p.text.includes(place)));
  // What the head officers do, in plain words.
  const job = isCollectorRole(l.role) ? t("job.head") : isSPRole(l.role) || isPoliceCommissionerRole(l.role) ? t("job.police") : null;
  const local = l.nameLocal && !isPlaceholderName(l.name) && l.nameLocal !== l.name ? l.nameLocal : null;
  return { place: elected ? town : null, role, local, party: l.party?.trim() || null, extra: showSeat ? town : job };
}

type LeaderProps = { l: Person<Leader>; state: string; district: string; onOpen: (l: Leader) => void };

export function LeaderCard({ l, state, district, onOpen, chosen }: LeaderProps & { chosen?: boolean }) {
  const { place, role, local, party, extra } = useLeaderText(l, state, district);
  return (
    <PersonCard
      name={l.name}
      chosen={chosen}
      role={<>{place && <><strong style={{ fontSize: "var(--ftp-fs-16)", color: "var(--ftp-text)" }}>{place}</strong> · </>}<RoleName parts={role} /></>}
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

export function LeaderRow({ l, state, district, onOpen }: LeaderProps) {
  const { place, role, local, party, extra } = useLeaderText(l, state, district);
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
          {place && <><strong>{place}</strong> · </>}
          <RoleName parts={role} />
          {extra && ` · ${extra}`}
        </>
      }
      aside={party ? <PartyName party={party} /> : undefined}
      onOpen={() => onOpen(l)}
    />
  );
}
