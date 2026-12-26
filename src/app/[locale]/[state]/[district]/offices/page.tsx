/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Govt offices near you: where an office is, and whether to go now.
//   title, how many offices we list and the usual hours right now → the
//   usual office week as seven days (states with checked hours) → the
//   offices as cards (a search field when there are more than SEARCH_FROM)
//   → news, share. A card opens the office in a sheet: call,
//   directions, address, hours, services and the guides that send you there.
//
// Opening hours, honestly:
//   • An office that lists its own hours shows Open, Lunch or Closed now.
//   • Most rows list none. The page then says what is USUAL for the state's
//     offices, only where an official order was checked
//     (StateConfig.officeHours), and asks people to call first.
//   • Every rule is worked out in India time. useNow() is 0 on the server, so
//     nothing about the time is drawn until the browser knows it.
//   • No "updated" date: GovOffice.updatedAt moves on any bulk edit.
//
// ?q=<words> fills the search (How to get certificates links here with the
// office a guide names). Names, addresses and services stay as published.
"use client";

import { use, useState } from "react";
import { useServiceName } from "@/hooks/useServiceName";
import { useTranslations } from "next-intl";
import { Building2, CalendarOff, Globe, Mail, MapPin, Phone, StickyNote, Tag, UserRound } from "lucide-react";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import NoDataCard from "@/components/common/NoDataCard";
import { useOffices, useServices } from "@/hooks/useRealtimeData";
import type { GovOffice, ServiceGuide } from "@/hooks/useRealtimeData";
import { useDistrictName, useFormat, useModuleText } from "@/i18n/client";
import { clockText } from "@/i18n/format-date";
import { CardGrid, ErrorBlock, IconChip, LoadingShell, ModulePage, PageHeader, Pill, Section, useShowAll } from "@/components/district/ui";
import { DetailList, DetailSheet } from "@/components/district/DetailSheet";
import { getStateConfig } from "@/lib/constants/state-config";
import { TapPicture } from "@/components/district/pictures";
import TopicNext, { TopicWhy } from "@/components/facts/TopicNext";
import PageEnd from "@/components/services-1/PageEnd";
import { usePlaceName } from "@/components/services-1/kit";
import { CARD_COLS, Lines } from "@/components/services-2/cards";
import { officeIcon } from "@/components/services-2/kind-icons";
import OfficeWeek from "@/components/services-2/OfficeWeek";
import {
  ActionLink,
  SearchBox,
  SheetBlock,
  SheetNote,
  SheetSmall,
  TagList,
  dataLang,
  extUrl,
  hostOf,
  mapsUrl,
  phoneList,
  searchRows,
  searchWords,
  telHref,
  useNow,
} from "@/components/services-2/kit";
import { useUrlQuery } from "@/hooks/useUrlQuery";

/** A list longer than this gets a search field. */
const SEARCH_FROM = 8;
/** Cards before "Show all". */
const FIRST_SHOWN = 6;

// ─── Hours (all times IST, 24-hour "HH:MM") ───

/**
 * What is USUAL for the state's Govt offices — used only for offices that
 * do not list their own hours, and always shown as "usually", with "call
 * first". From StateConfig.officeHours; null when the state's hours are not
 * checked. days: 0 = Sunday … 6 = Saturday; `someDays` = open on some of
 * these days only (Karnataka: not the 2nd and 4th Saturdays).
 */
type UsualHours = { days: readonly number[]; someDays: readonly number[]; open: string; close: string };

/** The per-day hour fields an office row may carry, by day number (0 = Sunday). */
const DAY_FIELDS = ["sundayHours", "mondayHours", "tuesdayHours", "wednesdayHours", "thursdayHours", "fridayHours", "saturdayHours"] as const;

/** Mon … Sun, the order people read a week in. */
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

/** The API sends every column of the table; the shared type lists fewer. */
type OfficeRow = GovOffice &
  Partial<Record<(typeof DAY_FIELDS)[number] | "lunchBreak" | "holidays" | "notes" | "updatedAt", string | null>> & {
    latitude?: number | null;
    longitude?: number | null;
  };

const bold = (c: React.ReactNode) => <strong>{c}</strong>;

/** "17:30" → 1050 minutes since midnight, or null. */
function toMinutes(hhmm: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

/** Short weekday name in the reader's language (0 = Sunday). 1 Jan 2023 was a Sunday. */
function weekdayName(day: number, intl: string, style: "short" | "long" = "short"): string {
  return new Intl.DateTimeFormat(intl, { weekday: style, timeZone: "UTC" }).format(new Date(Date.UTC(2023, 0, 1 + day)));
}

/** Minutes since midnight → "5:30 pm" / "ಸಂಜೆ 5:30", in the reader's language. */
function clockOf(mins: number, intl: string): string {
  return clockText(Math.floor(mins / 60) % 24, mins % 60, intl);
}

/** Weekday and minute of the day in India time. IST is UTC+05:30 all year. */
function inIST(ms: number): { day: number; minutes: number } {
  const ist = new Date(ms + 330 * 60_000);
  return { day: ist.getUTCDay(), minutes: ist.getUTCHours() * 60 + ist.getUTCMinutes() };
}

/** "10:00-17:30" (hyphen or dash, spaces allowed) → [open, close] minutes. */
function parseRange(value: string | null | undefined): [number, number] | null {
  const m = /(\d{1,2}:\d{2})\s*[-–—]\s*(\d{1,2}:\d{2})/.exec(value ?? "");
  if (!m) return null;
  const a = toMinutes(m[1]);
  const b = toMinutes(m[2]);
  return a !== null && b !== null ? [a, b] : null;
}

type Usual = "open" | "closed" | "someSat" | "sunday" | "closedDay";

/** What is usual right now (for offices with no hours of their own). */
function usualNow(ms: number, hours: UsualHours): Usual {
  const { day, minutes } = inIST(ms);
  if (day === 0) return "sunday";
  if (hours.someDays.includes(day)) return "someSat";
  if (!hours.days.includes(day)) return "closedDay";
  const open = toMinutes(hours.open) ?? 0;
  const close = toMinutes(hours.close) ?? 0;
  return minutes >= open && minutes < close ? "open" : "closed";
}

function hasOwnHours(o: OfficeRow): boolean {
  return DAY_FIELDS.some((f) => !!o[f]);
}

/** One office's status from its own hours, or null when it lists none. A day with no hours counts as closed. */
function ownStatus(o: OfficeRow, ms: number): { state: "open" | "lunch" | "closed"; today: [number, number] | null } | null {
  if (!hasOwnHours(o)) return null;
  const { day, minutes } = inIST(ms);
  const range = parseRange(o[DAY_FIELDS[day]]);
  if (!range || minutes < range[0] || minutes >= range[1]) return { state: "closed", today: range };
  const lunch = parseRange(o.lunchBreak);
  if (lunch && minutes >= lunch[0] && minutes < lunch[1]) return { state: "lunch", today: range };
  return { state: "open", today: range };
}

/**
 * Certificate guides that send you to an office like this one. A guide's
 * office ("Tahsildar Office / Nadakacheri") is split into alternatives;
 * a guide matches when every telling word (4+ letters) of one alternative
 * appears in this office's name, type or department. District and state
 * names are not telling words.
 */
function guidesFor(o: OfficeRow, guides: ServiceGuide[], placeWords: Set<string>): ServiceGuide[] {
  const hay = ` ${[o.name, o.type, o.department].join(" ").toLowerCase()} `;
  return guides.filter((g) =>
    g.office
      .split(/\/|\bor\b|,/i)
      .map((alt) => searchWords(alt).filter((w) => w.length >= 4 && !placeWords.has(w)))
      .some((words) => words.length > 0 && words.every((w) => hay.includes(w))),
  );
}

function OfficesPageInner({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const base = `/${locale}/${state}/${district}`;
  const t = useTranslations("page_offices");
  const f = useFormat();
  const mt = useModuleText();
  const localName = usePlaceName();
  const serviceName = useServiceName();
  const districtName = useDistrictName(state, district);
  const askedFor = useUrlQuery().get("q") ?? "";
  const { data, isLoading, error } = useOffices(district, state);
  const { data: guideData } = useServices(district, state);
  // What was typed here, or else the search the link came with.
  const [typed, setSearch] = useState<string | null>(null);
  const search = typed ?? askedFor;
  const [openId, setOpenId] = useState<string | null>(null);
  const now = useNow();

  const dayName = (d: number) => weekdayName(d, f.intl);
  const rangeText = (r: [number, number]) => t("range", { open: clockOf(r[0], f.intl), close: clockOf(r[1], f.intl) });
  // The state's usual office hours, only where an official order was checked.
  const usualCfg: UsualHours | null = getStateConfig(state, district)?.officeHours ?? null;
  const usualRange = usualCfg ? rangeText([toMinutes(usualCfg.open) ?? 0, toMinutes(usualCfg.close) ?? 0]) : "";
  const usualHours = usualCfg
    ? t("usualHours", {
        from: dayName(usualCfg.days[0]),
        to: dayName(usualCfg.days[usualCfg.days.length - 1]),
        hours: usualRange,
      })
    : null;

  const offices: OfficeRow[] = ((data?.data ?? []) as OfficeRow[]).filter((o) => o.active);
  const guides: ServiceGuide[] = (guideData?.data ?? []).filter((g) => g.active);
  const placeWords = new Set([...searchWords(district.replace(/-/g, " ")), ...searchWords(state.replace(/-/g, " ")), ...searchWords(districtName)]);

  const usual = now > 0 && usualCfg ? usualNow(now, usualCfg) : null;
  const today = now > 0 ? inIST(now).day : null;

  const found = searchRows(offices, search, (o) => [o.name, o.nameLocal, o.department, o.type, o.address, ...o.services]);
  const list = useShowAll(found, FIRST_SHOWN);

  const open = offices.find((o) => o.id === openId) ?? null;
  const openStatus = open && now > 0 ? ownStatus(open, now) : null;
  const openPhones = open ? phoneList(open.phone) : [];
  const openSite = open ? extUrl(open.website) : null;
  const openGuides = open ? guidesFor(open, guides, placeWords) : [];

  return (
    <ModulePage>
      <PageHeader
        title={mt.label("offices")}
        description={
          offices.length > 0 ? (
            <>
              {t.rich("answer", { district: districtName, offices: offices.length, b: bold })}{" "}
              {usual && usualHours && now > 0
                ? t.rich(`now.${usual}`, { day: weekdayName(inIST(now).day, f.intl, "long"), time: clockOf(inIST(now).minutes, f.intl), hours: usualHours, b: bold })
                : t("sheet.callFirst")}
            </>
          ) : (
            t("description")
          )
        }
      />

      {isLoading && <LoadingShell rows={4} />}
      {error && <ErrorBlock />}
      {!isLoading && !error && offices.length === 0 && <NoDataCard module="offices" district={district} state={state} />}

      {offices.length > 0 && usualCfg && (
        <Section title={t("week.title")}>
          <OfficeWeek
            days={usualCfg.days}
            someDays={usualCfg.someDays}
            today={today}
            dayName={(d, style) => weekdayName(d, f.intl, style)}
            hours={usual === "open" || usual === "closed" ? null : usualRange}
          />
        </Section>
      )}

      {!isLoading && !error && offices.length > 0 && (
        <Section title={t("list.title")}>
          {(offices.length > SEARCH_FROM || search !== "") && (
            <div style={{ marginBottom: 12 }}>
              <SearchBox id="office-search" label={t("list.searchLabel")} placeholder={t("list.searchPlaceholder")} value={search} onChange={setSearch} />
            </div>
          )}
          {found.length === 0 ? (
            <p className="ftp-body" role="status">{t("list.noMatch")}</p>
          ) : (
            <CardGrid cols={CARD_COLS}>
              {list.rows.map((o) => {
                const status = now > 0 ? ownStatus(o, now) : null;
                const name = localName(o.name, o.nameLocal);
                return (
                  <TapPicture
                    key={o.id}
                    media={<IconChip icon={officeIcon(o)} size={40} />}
                    title={name.text}
                    titleLang={name.lang ?? dataLang(name.text, locale)}
                    local={o.department}
                    localLang={dataLang(o.department, locale)}
                    badge={status && <Pill tone={status.state === "open" ? "live" : status.state === "lunch" ? "warn" : "neutral"}>{t(`status.${status.state}`)}</Pill>}
                    onOpen={() => setOpenId(o.id)}
                  >
                    <Lines
                      rows={[
                        { icon: MapPin, text: o.address, lang: dataLang(o.address, locale) },
                        { icon: Phone, text: phoneList(o.phone)[0] },
                      ]}
                    />
                  </TapPicture>
                );
              })}
            </CardGrid>
          )}
          {list.button}
        </Section>
      )}

      {offices.length > 0 && <TopicWhy locale={locale} state={state} district={district} why={{ q: t("why.q"), a: t("why.a") }} />}
      <TopicNext locale={locale} state={state} district={district} topic="offices" />
      <PageEnd module="offices" locale={locale} state={state} district={district} />

      {/* Everything about one office. */}
      <DetailSheet
        open={!!open}
        onClose={() => setOpenId(null)}
        icon={open ? officeIcon(open) : undefined}
        title={open?.name ?? ""}
        titleLang={open ? dataLang(open.name, locale) : undefined}
        subtitle={open?.nameLocal ? <span lang={dataLang(open.nameLocal, locale)}>{open.nameLocal}</span> : open?.department}
        footer={
          open && (
            <>
              {openPhones.length > 0 && (
                <ActionLink href={telHref(openPhones[0])} primary>
                  {t("sheet.call")}
                </ActionLink>
              )}
              <ActionLink href={mapsUrl(`${open.name}, ${open.address}`, open.latitude, open.longitude)} newTab primary={openPhones.length === 0}>
                {t("sheet.directions")}
              </ActionLink>
              {openSite && (
                <ActionLink href={openSite} newTab>
                  {t("sheet.website")}
                </ActionLink>
              )}
            </>
          )
        }
      >
        {open && (
          <>
            {/* Open or closed now, from the office's own hours when it lists them. */}
            {now > 0 && (
              <SheetNote>
                {openStatus
                  ? openStatus.today
                    ? t.rich(`sheet.own.${openStatus.state}`, { hours: rangeText(openStatus.today), b: bold })
                    : t.rich("sheet.own.closedToday", { b: bold })
                  : usualHours
                    ? t.rich("sheet.noHours", { hours: usualHours, b: bold })
                    : t("sheet.noHoursUnknown")}
              </SheetNote>
            )}

            <DetailList
              rows={[
                { icon: Building2, label: t("sheet.department"), value: open.department, lang: dataLang(open.department, locale) },
                { icon: Tag, label: t("sheet.type"), value: open.type && open.type !== open.department ? open.type : null, lang: dataLang(open.type, locale) },
                {
                  icon: UserRound,
                  label: t("sheet.head"),
                  value: open.headName ? (open.headDesignation ? `${open.headName} (${open.headDesignation})` : open.headName) : null,
                  lang: dataLang(open.headName, locale),
                },
                { icon: MapPin, label: t("sheet.address"), value: open.address, lang: dataLang(open.address, locale) },
                {
                  icon: Phone,
                  label: t("sheet.phone"),
                  value:
                    openPhones.length > 0 ? (
                      <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                        {openPhones.map((p) => (
                          <a key={p} href={telHref(p)} className="ftp-num" style={{ color: "var(--ftp-brand)", minHeight: 44, display: "inline-flex", alignItems: "center" }}>
                            {p}
                          </a>
                        ))}
                      </span>
                    ) : null,
                },
                {
                  icon: Mail,
                  label: t("sheet.email"),
                  value: open.email ? (
                    <a href={`mailto:${open.email}`} style={{ color: "var(--ftp-brand)" }}>
                      {open.email}
                    </a>
                  ) : null,
                },
                {
                  icon: Globe,
                  label: t("sheet.website"),
                  value: openSite ? (
                    <a href={openSite} target="_blank" rel="noopener noreferrer" style={{ color: "var(--ftp-brand)" }}>
                      {hostOf(openSite)}
                    </a>
                  ) : null,
                },
                { icon: CalendarOff, label: t("sheet.holidays"), value: open.holidays, lang: dataLang(open.holidays, locale) },
                { icon: StickyNote, label: t("sheet.notes"), value: open.notes, lang: dataLang(open.notes, locale) },
              ]}
            />

            {hasOwnHours(open) && (
              <SheetBlock title={t("sheet.hoursTitle")}>
                <DetailList
                  rows={[
                    ...WEEK_ORDER.map((d) => {
                      const r = parseRange(open[DAY_FIELDS[d]]);
                      return {
                        label: d === today ? <strong>{weekdayName(d, f.intl, "long")}</strong> : weekdayName(d, f.intl, "long"),
                        value: r ? rangeText(r) : open[DAY_FIELDS[d]] || t("sheet.closedDay"),
                      };
                    }),
                    ...(parseRange(open.lunchBreak) ? [{ label: t("sheet.lunch"), value: rangeText(parseRange(open.lunchBreak) as [number, number]) }] : []),
                  ]}
                />
                <SheetSmall>{t("sheet.ist")}</SheetSmall>
              </SheetBlock>
            )}

            {open.services.length > 0 && (
              <SheetBlock title={t("sheet.services")}>
                <TagList items={open.services} lang={dataLang(open.services[0], locale)} />
              </SheetBlock>
            )}

            {openGuides.length > 0 && (
              <SheetBlock title={t("sheet.guides")}>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {openGuides.slice(0, 6).map((g) => {
                    const name = localName(g.serviceName, serviceName(g.serviceName, g.serviceNameLocal));
                    return (
                      <ActionLink key={g.id} href={`${base}/services?open=${encodeURIComponent(g.id)}`}>
                        <span lang={name.lang ?? dataLang(name.text, locale)}>{name.text}</span>
                      </ActionLink>
                    );
                  })}
                </div>
              </SheetBlock>
            )}

            <SheetSmall>{t("sheet.callFirst")}</SheetSmall>
          </>
        )}
      </DetailSheet>
    </ModulePage>
  );
}

export default function OfficesPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const mt = useModuleText();
  return (
    <ModuleErrorBoundary moduleName={mt.label("offices")}>
      <OfficesPageInner params={params} />
    </ModuleErrorBoundary>
  );
}
