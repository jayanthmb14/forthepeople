/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Pieces of "Helplines & your rights" (citizen-corner):
//   getHelplines   the numbers to call in a state, grouped by need (KINDS)
//   getRights      the rights shown in a district
//   RightSheet     one right in plain words: 3 steps, the law, the links
// Text: page_citizen-corner (helplines.<key>.*, rights.<id>.*).
"use client";

import { useTranslations } from "next-intl";
import { DetailList, DetailSheet } from "@/components/district/DetailSheet";
import { HowItWorks } from "@/components/district/visuals";
import { ActionLink, SheetBlock, SheetSmall } from "@/components/services-2/kit";
import { useModuleText } from "@/i18n/client";
import { getStateConfig } from "@/lib/constants/state-config";

/** What people need when they call, the most urgent first. */
export const KINDS = ["emergency", "care", "complaints"] as const;
export type HelplineKind = (typeof KINDS)[number];

export interface Helpline {
  key: string;
  number: string;
  kind: HelplineKind;
  /** Only in these states (state slugs). Absent = a national number. */
  states?: string[];
  /** A state's own number for the same service (e.g. Delhi's CATS ambulance is 102). */
  numberByState?: Record<string, string>;
}

/**
 * Helplines. The name and "when to call" are messages (helplines.<key>.*).
 * Checked 27 Sep 2026 (docs/DATA-FIXES-2026-09.md):
 *   - women: 181 is the Women Helpline (MWCD, Mission Shakti), national and
 *     24x7. 1091 is only a police women's line in some states.
 *   - road: 1073 is a city traffic-police line (Kolkata, Amritsar), not a
 *     national number. 1033 is NHAI's 24x7 national-highway helpline.
 *   - corruption: 1064 is the Anti-Corruption Bureau number in Telangana
 *     and Maharashtra (their ACB sites say so); it is not national, so it is
 *     shown only there.
 *   - consumer: the National Consumer Helpline now lists 1915 (8 am–8 pm).
 *   - ambulance: Delhi's government ambulance (CATS) is 102, not 108.
 *   - police 100 removed: 112 (ERSS) is the police emergency number now and
 *     100 could not be confirmed on an official page (verified or hidden).
 */
const ALL_HELPLINES: Helpline[] = [
  { key: "national", number: "112", kind: "emergency" },
  { key: "ambulance", number: "108", kind: "emergency", numberByState: { delhi: "102" } },
  { key: "fire", number: "101", kind: "emergency" },
  { key: "road", number: "1033", kind: "emergency" },
  { key: "women", number: "181", kind: "care" },
  { key: "child", number: "1098", kind: "care" },
  { key: "senior", number: "14567", kind: "care" },
  { key: "cyber", number: "1930", kind: "complaints" },
  { key: "corruption", number: "1064", kind: "complaints", states: ["telangana", "maharashtra"] },
  { key: "consumer", number: "1915", kind: "complaints" },
  { key: "pmkisan", number: "155261", kind: "complaints" },
];

/** The helplines for one state: national ones, that state's own lines, and its own number where it differs. */
export function getHelplines(stateSlug: string): Helpline[] {
  return ALL_HELPLINES.filter((h) => !h.states || h.states.includes(stateSlug)).map((h) =>
    h.numberByState?.[stateSlug] ? { ...h, number: h.numberByState[stateSlug] } : h,
  );
}

export interface Right {
  id: string;
  /** Official website, when there is one national site. */
  site?: string;
  /** Our page that helps with it (module slug). */
  module?: string;
  /** Extra value for the description (the city corporation's name). */
  body?: string;
}

/**
 * Rural work guarantee. The VB-G RAM G Act (Viksit Bharat – Guarantee for
 * Rozgar and Ajeevika Mission (Gramin) Act, 2025) replaced MGNREGA on
 * 1 July 2026: 125 days of wage work a year per rural household (MGNREGA
 * gave 100); e-KYC'd MGNREGA job cards stay valid until Gramin Rozgar
 * Guarantee Cards are issued; wages weekly or within 15 days of the muster
 * roll closing. Source: PIB, Ministry of Rural Development, 11 May 2026
 * (https://www.pib.gov.in/PressReleasePage.aspx?PRID=2259703), checked
 * 28 Sep 2026. Rural households only, so fully urban districts do not get
 * this card.
 */
const RURAL_WORK: Right = { id: "ruralWork", site: "https://rural.gov.in", module: "schemes" };

/** The rights shown, with the local-government one picked for the state. */
export function getRights(stateSlug: string, districtSlug?: string): Right[] {
  const sc = getStateConfig(stateSlug, districtSlug);
  const isUrban = sc ? !sc.gramPanchayatApplicable : false;
  // A district split between several local bodies (New Delhi: NDMC, MCD,
  // Delhi Cantonment Board) gets "your local council", naming them all,
  // instead of one city corporation's ward committees.
  const local: Right = !isUrban
    ? { id: "gramSabha", module: "gram-panchayat" }
    : sc?.municipalBodies?.length
      ? { id: "localBodies", body: sc.municipalBodies.join(", ") }
      : { id: sc?.municipalBody ? "wardBody" : "ward", body: sc?.municipalBody ?? undefined };
  return [
    { id: "rti", site: "https://rtionline.gov.in", module: "file-rti" },
    { id: "food", site: "https://nfsa.gov.in", module: "schemes" },
    { id: "education", module: "schools" },
    ...(isUrban ? [] : [RURAL_WORK]),
    local,
    { id: "consumer", site: "https://consumerhelpline.gov.in" },
  ];
}

export function RightSheet({ r, onClose, base }: { r: Right | null; onClose: () => void; base: string }) {
  const t = useTranslations("page_citizen-corner");
  const mt = useModuleText();
  if (!r) return null;
  return (
    <DetailSheet
      open
      onClose={onClose}
      title={t(`rights.${r.id}.title`)}
      footer={
        r.site || r.module ? (
          <>
            {r.site && <ActionLink href={r.site} primary newTab>{t("officialSite")}</ActionLink>}
            {r.module && <ActionLink href={`${base}/${r.module}`} primary={!r.site}>{t("openPage", { page: mt.label(r.module) })}</ActionLink>}
          </>
        ) : undefined
      }
    >
      <p className="ftp-body">{t(`rights.${r.id}.more`, { body: r.body ?? "" })}</p>
      <SheetBlock title={t("howToUse")}>
        <HowItWorks steps={(["step1", "step2", "step3"] as const).map((k) => ({ title: t(`rights.${r.id}.${k}`) }))} />
      </SheetBlock>
      <DetailList rows={[{ label: t("law"), value: t(`rights.${r.id}.law`) }]} />
      <SheetSmall>{t("rightsNote")}</SheetSmall>
    </DetailSheet>
  );
}
