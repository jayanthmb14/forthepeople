/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Hospitals & health: whom do I call, and where do I go?
//   title and whom to call → numbers to call → hospitals and health centres
//   → doctors' and nurses' posts → where to go for care, as stairs → schemes
//   → news.
//
// Hospitals are the health rows of the "offices" response; a row opens the
// place in a sheet. Staff posts show only when there are official rows.
// Scheme amounts are shown only where the official page was opened
// (25 Dec 2026): PIB for PM-JAY, swasthyasathi.gov.in, telangana.gov.in.
//
// Text: page_health. Hospital names, addresses and services are data and
// stay as published; scheme names are proper nouns.
"use client";

import { use, useState } from "react";
import { useTranslations } from "next-intl";
import { useDistrictData } from "@/hooks/useDistrictData";
import { Ambulance, Baby, Brain, Building2, ExternalLink, FlaskConical, HeartHandshake, HeartPulse, Hospital, House, Landmark, ShieldCheck, Siren, Stethoscope, type LucideIcon } from "lucide-react";
import { CardGrid, ModulePage, PageHeader, Section, EmptyState, IconChip, LoadingShell, Pill, ToolbarButton, useShowAll } from "@/components/district/ui";
import { DetailSheet, DetailList } from "@/components/district/DetailSheet";
import { ambulanceNumber, hasOwnAmbulance } from "@/lib/civic/ambulance";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import StaffingSection from "@/components/district/daily-services/StaffingSection";
import { SearchBox, ActionLink, SheetNote, SheetHeading, TagList, matches, mapsUrl, telHref, useNow, usePlaceName } from "@/components/services-1/kit";
import { CARD_COLS, PhoneCard } from "@/components/services-2/cards";
import { Row, Rows } from "@/components/services-2/rows";
import { Stairs } from "@/components/services-1/pictures";
import TopicNext, { TopicWhy } from "@/components/facts/TopicNext";
import PageEnd from "@/components/services-1/PageEnd";
import { getStateConfig } from "@/lib/constants/state-config";
import { useDistrictName, useFormat, useModuleText, usePlaceText } from "@/i18n/client";

/** A government office row as the offices API returns it (Prisma GovOffice). */
interface Office {
  id: string;
  name: string;
  nameLocal?: string | null;
  department: string;
  type: string;
  address: string;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  headName?: string | null;
  headDesignation?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  mondayHours?: string | null;
  tuesdayHours?: string | null;
  wednesdayHours?: string | null;
  thursdayHours?: string | null;
  fridayHours?: string | null;
  saturdayHours?: string | null;
  sundayHours?: string | null;
  lunchBreak?: string | null;
  services?: string[] | null;
  holidays?: string | null;
  notes?: string | null;
  active?: boolean;
}

/** Health places: hospitals, health centres, clinics and the health department. */
const HEALTH_RE = /hospital|health|medical|\bphc\b|\bchc\b|clinic|dispensary|a+rogya|maternity|ayush|nursing|sub-?cent(re|er)/i;
/** …but not the water-works department that shares the word "health". */
const NOT_HEALTH_RE = /public health engineering|\bphed\b/i;

function isHealthPlace(o: Office): boolean {
  if (o.active === false) return false;
  const text = `${o.type} ${o.department} ${o.name}`;
  return HEALTH_RE.test(text) && !NOT_HEALTH_RE.test(text);
}

/** The picture of a place: a health centre, a government department, else a hospital. */
function placeIcon(o: Office): LucideIcon {
  const text = `${o.type} ${o.name}`;
  if (/hospital|medical college/i.test(text)) return Hospital;
  if (/directorate|department|dept|\boffice/i.test(text)) return Building2;
  return Stethoscope;
}

/** Opening hours, Monday first, from the row's day fields. */
const DAY_FIELDS = ["mondayHours", "tuesdayHours", "wednesdayHours", "thursdayHours", "fridayHours", "saturdayHours", "sundayHours"] as const;
/** A date on each weekday (1 Jan 2024 was a Monday), for Intl day names. */
const dayDate = (i: number) => new Date(Date.UTC(2024, 0, 1 + i, 6, 30));
const WEEKDAY_IST = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", weekday: "short" });
const WEEKDAY_INDEX: Record<string, number> = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };

/** National health lines after the state's ambulance, the emergency one first. Verified or hidden (docs/DATA-FIXES-2026-09.md). */
const HELPLINES: { id: string; number: string; icon: LucideIcon }[] = [
  { id: "emergency", number: "112", icon: Siren },
  { id: "icall", number: "9152987821", icon: Brain },
  { id: "poison", number: "1800-116-117", icon: FlaskConical },
  { id: "ayushman", number: "14555", icon: ShieldCheck },
];

/** A scheme: `name` is the official name (not translated), `id` keys its description. */
interface HealthScheme {
  id: string;
  name: string;
  icon?: LucideIcon;
  url?: string;
}

const NATIONAL_SCHEMES: HealthScheme[] = [
  { id: "pmjay", name: "Ayushman Bharat PM-JAY", icon: ShieldCheck, url: "https://pmjay.gov.in" },
  { id: "jsy", name: "Janani Suraksha Yojana", icon: Baby, url: "https://nhm.gov.in/index1.php?lang=1&level=3&lid=309&sublinkid=841" },
  { id: "rbsk", name: "Rashtriya Bal Swasthya Karyakram (RBSK)", icon: HeartPulse, url: "https://nhm.gov.in/index4.php?lang=1&level=0&linkid=499&lid=773" },
];

const STATE_HEALTH_SCHEMES: Record<string, HealthScheme | HealthScheme[]> = {
  karnataka: { id: "karnataka", name: "Arogya Karnataka" },
  telangana: { id: "telangana", name: "Aarogyasri", url: "https://aarogyasri.telangana.gov.in" },
  "tamil-nadu": { id: "tamil-nadu", name: "CMCHIS", url: "https://www.cmchistn.com" },
  delhi: { id: "delhi", name: "Delhi Arogya Kosh" },
  maharashtra: { id: "maharashtra", name: "MJPJAY" },
  // The state started its new scheme and Ayushman Bharat on 16 Aug 2026 (Akashvani News, the
  // government's radio; wb.gov.in says the same). No order found on what became of Swasthya
  // Sathi, whose site is still up (looked 26 Dec 2026), so its line says to ask first.
  "west-bengal": [
    { id: "west-bengal-new", name: "Mukhyamantri Swasthya Bima Yojana", url: "https://newsonair.gov.in/ayushman-bharat-health-insurance-scheme-formally-launched-in-west-bengal/" },
    { id: "west-bengal", name: "Swasthya Sathi", url: "https://swasthyasathi.gov.in" },
  ],
  "uttar-pradesh": { id: "uttar-pradesh", name: "Ayushman Bharat UP" },
};

/** The state's name for its secondary hospitals → message key. */
const SUB_HOSPITAL_KEY: Record<string, string> = {
  "Taluk Hospitals": "taluk",
  "Area Hospitals": "area",
  "Zonal Hospitals": "zonal",
  "Sub-District Hospitals": "subDistrict",
  "Block Hospitals": "block",
  "Community Health Centres": "chc",
};

/** A phone number or an address to write to, inside the sheet. */
const LINK: React.CSSProperties = { color: "var(--ftp-brand)", display: "inline-flex", alignItems: "center", minHeight: 44 };

/** The government's own register of hospitals and clinics; its search is open to all (read 25 Dec 2026). */
const ALL_FACILITIES = "https://nhpr.abdm.gov.in/nhpr/v4/search";

/** A list longer than this gets a search field. */
const SEARCH_FROM = 8;

function HealthPageInner({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const t = useTranslations("page_health");
  const tUnit = useTranslations("subUnitOne");
  const f = useFormat();
  const mt = useModuleText();
  const placeText = usePlaceText();
  const place = usePlaceName();
  const districtName = useDistrictName(state, district);
  const now = useNow();
  const { data: officeData, isLoading: officesLoading } = useDistrictData<Office[]>("offices", district, state);
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const bNum = (c: React.ReactNode) => <strong>{c}</strong>;

  // Hospitals and health centres listed for the district.
  const places = (officeData?.data ?? []).filter(isHealthPlace);
  const listed = places.filter((p) => matches(query, p.name, p.nameLocal, p.type, p.address, ...(p.services ?? [])));
  const list = useShowAll(listed, SEARCH_FROM);
  const open = places.find((p) => p.id === openId) ?? null;

  // Today's hours (India time) from the row's own day field.
  const todayIndex = now ? WEEKDAY_INDEX[WEEKDAY_IST.format(new Date(now))] : -1;
  const todayHours = (p: Office) => (todayIndex >= 0 ? p[DAY_FIELDS[todayIndex]] ?? null : null);
  const dayLong = DAY_FIELDS.map((_, i) => f.date(dayDate(i), { weekday: "long" }));

  const stateSchemes = [STATE_HEALTH_SCHEMES[state] ?? []].flat();
  const schemes = [
    ...NATIONAL_SCHEMES.map((s) => ({ ...s, tag: t("schemes.central") })),
    ...stateSchemes.map((s) => ({ ...s, tag: t("schemes.stateScheme", { state: placeText.state(state) }) })),
  ];

  // Where to go for care: village → district, with the state's own names.
  const config = getStateConfig(state, district);
  const subLabelEn = config?.healthSubLabel ?? "Taluk Hospitals";
  const unitEn = config?.subDistrictUnit ?? "Taluk";
  // A city district (Kolkata) has boroughs and no block hospitals.
  const subKey = unitEn === "Borough" ? "city" : SUB_HOSPITAL_KEY[subLabelEn];
  const unit = tUnit.has(unitEn) ? tUnit(unitEn) : unitEn;
  const ambulance = ambulanceNumber(state);
  const steps = [
    { icon: House, title: t("care.subCentre"), body: t("care.subCentreDesc") },
    { icon: Stethoscope, title: t("care.phc"), body: t("care.phcDesc") },
    { icon: Building2, title: subKey ? t(`care.sub.${subKey}`) : subLabelEn, body: t("care.subDesc", { unit: unit.toLowerCase() }) },
    { icon: Hospital, title: t("care.district"), body: t("care.districtDesc") },
  ];

  return (
    <ModulePage>
      <PageHeader title={mt.label("health")} description={t.rich("answer", { b: bNum, ambulance })} />

      <Section title={t("helplines.title")}>
        <CardGrid cols={CARD_COLS}>
          {[...(hasOwnAmbulance(state) ? [{ id: "ambulance", number: ambulance, icon: Ambulance }] : []), ...HELPLINES].map((h) => {
            const name = t(`helplines.${h.id}`);
            return <PhoneCard key={h.id} icon={h.icon} name={name} number={h.number} hint={t("helplines.tap")} ariaLabel={t("helplines.call", { name, number: h.number })} />;
          })}
        </CardGrid>
      </Section>

      <Section title={t("list.title")}>
        {officesLoading ? (
          <LoadingShell rows={3} />
        ) : places.length === 0 ? (
          <EmptyState
            title={t("list.empty", { district: districtName })}
            action={
              <ToolbarButton icon={ExternalLink} href={mapsUrl(t("list.mapQuery", { district: districtName }))} external>
                {t("list.onMap")}
              </ToolbarButton>
            }
          />
        ) : (
          <>
            {places.length > SEARCH_FROM && (
              <div style={{ marginBottom: 12 }}>
                <SearchBox id="health-search" label={t("list.searchLabel")} placeholder={t("list.searchPlaceholder")} value={query} onChange={setQuery} />
              </div>
            )}
            {listed.length === 0 ? (
              <p className="ftp-body" role="status">{t("list.noMatch", { query })}</p>
            ) : (
              <Rows label={t("list.title")}>
                {list.rows.map((p) => {
                  const nm = place(p.name, p.nameLocal);
                  return (
                    <Row
                      key={p.id}
                      media={<IconChip icon={placeIcon(p)} size={36} />}
                      title={nm.text}
                      titleLang={nm.lang}
                      sub={[p.address, p.phone, todayHours(p) && t("list.today", { hours: todayHours(p) ?? "" })].filter(Boolean).join(" · ")}
                      onOpen={() => setOpenId(p.id)}
                    />
                  );
                })}
              </Rows>
            )}
            {list.button}
            <TopicWhy
              locale={locale}
              state={state}
              district={district}
              why={{
                q: t("why.q"),
                a: t.rich("why.a", { district: districtName, a: (c) => <a href={ALL_FACILITIES} target="_blank" rel="noopener noreferrer">{c}</a> }),
              }}
            />
          </>
        )}
      </Section>

      {/* Are the doctors' and nurses' posts filled? (nothing without rows) */}
      <StaffingSection module="health" district={district} state={state} />

      <Section title={t("care.title")}>
        <Stairs steps={steps} />
      </Section>

      <Section title={t("schemes.title")}>
        <Rows label={t("schemes.title")}>
          {schemes.map((s) => (
            <Row
              key={s.id}
              longTitle
              media={<IconChip icon={s.icon ?? HeartHandshake} size={36} />}
              title={s.name}
              sub={t(`schemes.desc.${s.id}`)}
              aside={<Pill icon={Landmark}>{s.tag}</Pill>}
              href={s.url}
            />
          ))}
        </Rows>
      </Section>

      <TopicNext locale={locale} state={state} district={district} topic="health" />
      <PageEnd module="health" locale={locale} state={state} district={district} shareText={t("end.share", { district: districtName, ambulance })} />

      {/* The sheet: everything about one hospital or health centre. */}
      <DetailSheet
        open={open !== null}
        onClose={() => setOpenId(null)}
        icon={open ? placeIcon(open) : undefined}
        title={open ? place(open.name, open.nameLocal).text : ""}
        titleLang={open ? place(open.name, open.nameLocal).lang : undefined}
        subtitle={open?.type}
        footer={
          open ? (
            <>
              {open.phone && (
                <ActionLink href={telHref(open.phone)} primary ariaLabel={t("sheet.callAria", { number: open.phone })}>
                  {t("sheet.call")}
                </ActionLink>
              )}
              <ActionLink href={mapsUrl(`${open.name}, ${open.address}`, open.latitude, open.longitude)} primary={!open.phone} newTab>
                {t("sheet.directions")}
              </ActionLink>
              {open.website && (
                <ActionLink href={open.website.startsWith("http") ? open.website : `https://${open.website}`} newTab>
                  {t("sheet.site")}
                </ActionLink>
              )}
            </>
          ) : undefined
        }
      >
        {open && (
          <>
            <SheetNote>
              {todayHours(open) ? t.rich("sheet.today", { hours: todayHours(open) ?? "", b: bNum }) : t("sheet.callFirst")}
            </SheetNote>
            <DetailList
              rows={[
                { label: t("sheet.department"), value: open.department },
                { label: t("sheet.address"), value: open.address },
                {
                  label: t("sheet.phone"),
                  value: open.phone ? (
                    <a href={telHref(open.phone)} className="ftp-num" style={LINK}>
                      {open.phone}
                    </a>
                  ) : null,
                },
                {
                  label: t("sheet.email"),
                  value: open.email ? (
                    <a href={`mailto:${open.email}`} style={LINK}>
                      {open.email}
                    </a>
                  ) : null,
                },
                {
                  label: t("sheet.head"),
                  value: open.headName ? (open.headDesignation ? t("sheet.headValue", { name: open.headName, role: open.headDesignation }) : open.headName) : null,
                },
                { label: t("sheet.lunch"), value: open.lunchBreak },
                { label: t("sheet.holidays"), value: open.holidays },
                { label: t("sheet.notes"), value: open.notes },
              ]}
            />
            {(open.services?.length ?? 0) > 0 && (
              <>
                <SheetHeading>{t("sheet.services")}</SheetHeading>
                <TagList items={open.services ?? []} />
              </>
            )}
            {DAY_FIELDS.some((d) => open[d]) && (
              <>
                <SheetHeading>{t("sheet.hours")}</SheetHeading>
                <DetailList
                  rows={DAY_FIELDS.map((d, i) => ({
                    label: i === todayIndex ? t("sheet.dayToday", { day: dayLong[i] }) : dayLong[i],
                    value: open[d] ? <span className="ftp-num">{open[d]}</span> : null,
                  }))}
                />
              </>
            )}
            <p className="ftp-label" style={{ fontWeight: 400 }}>{t("sheet.note")}</p>
          </>
        )}
      </DetailSheet>
    </ModulePage>
  );
}

export default function HealthPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const mt = useModuleText();
  return (
    <ModuleErrorBoundary moduleName={mt.label("health")}>
      <HealthPageInner params={params} />
    </ModuleErrorBoundary>
  );
}
