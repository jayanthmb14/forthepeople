/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Holidays 2027: the next one as a calendar leaf, the long weekends, then the
// year month by month. The page is a file that can be days old, so what
// hangs on today ("in 20 days", what is over) follows the reader's own clock
// (useClientNow); the first drawing shows plain dates only.
// Words: "page_holidays"; common ones in "page_facts".
"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Briefcase, Building2, CalendarDays, CalendarHeart, CalendarPlus, Info, Landmark, Moon, School, Sun, type LucideIcon } from "lucide-react";
import { IconChip, ModulePage, PageHeader, PictureCard, ShowAllButton, SimpleWords, ToolbarButton, useShowAll } from "@/components/district/ui";
import { FactNotes, FactPair, FactStack, NextStep, PhoneFold } from "@/components/facts/parts";
import { PageActions, useClientNow } from "@/components/district/page-kit";
import { useHydrated } from "@/hooks/useHydrated";
import { useDistrictName, useFormat, usePlaceText } from "@/i18n/client";
import type { FactSource } from "@/lib/facts";
import { daysBetween, followsMoon, isWeekday, todayInIndia, toIcs, type Holiday, type LongWeekend } from "./holidays";
import s from "./holidays.module.css";

const MONTHS = Array.from({ length: 12 }, (_, i) => `2027-${String(i + 1).padStart(2, "0")}`);
/** Months a phone shows before "Show all 12 months". */
const PHONE_MONTHS = 3;
/** These two leave out a festival that falls on a Sunday. */
const LEAVES_OUT = ["karnataka", "west-bengal"];
const NOTED = ["karnataka", "tamil-nadu", "maharashtra", "west-bengal", "delhi"];

export default function HolidaysView({ locale, state, district, central, holidays, long, source }: { locale: string; state: string; district: string; /** The state's own list could not be opened. */ central: boolean; holidays: Holiday[]; long: LongWeekend[]; source: FactSource }) {
  const t = useTranslations("page_holidays");
  const f = useFormat();
  const name = useDistrictName(state, district);
  const stateName = usePlaceText().state(state);
  const hydrated = useHydrated();
  const today = todayInIndia(useClientNow());
  const [allMonths, setAllMonths] = useState(false);
  const base = `/${locale}/${state}/${district}`;

  const day = (date: string, opts: Intl.DateTimeFormatOptions) => f.date(`${date}T00:00:00Z`, opts);
  const fullDay = (date: string) => day(date, { weekday: "long", day: "numeric", month: "long" });
  const names = (keys: string[]) => new Intl.ListFormat(f.intl, { type: "conjunction" }).format(keys.map((k) => t(`name.${k}`)));

  /** Two festivals can share a day and only one of them follow the moon. */
  const moonNote = (h: Holiday) => {
    const moving = h.names.filter(followsMoon);
    if (moving.length === 0) return undefined;
    return moving.length === h.names.length ? t("moon.long") : t("moon.one", { name: names(moving) });
  };

  const next = holidays.find((h) => h.date >= today);
  const after = next ? holidays.filter((h) => h.date > next.date).slice(0, 3) : [];
  const inDays = next ? daysBetween(today, next.date) : 0;
  const workdays = holidays.filter((h) => isWeekday(h.date)).length;
  const count = t(central ? "answer.countCentral" : "answer.count", { n: holidays.length, w: workdays, state: stateName });
  const answer = `${central ? `${t("answer.central", { state: stateName })} ` : ""}${next ? t("answer.next", { name: names(next.names), day: fullDay(next.date) }) : t("answer.over")} ${count}`;

  const ahead = long.filter((x) => x.days[x.days.length - 1].date >= today);
  const weekends = useShowAll(ahead, 3, t("long.all", { n: f.number(ahead.length) }));
  const firstMonth = Math.min(MONTHS.length - PHONE_MONTHS, Math.max(0, MONTHS.findIndex((m) => m >= today.slice(0, 7))));

  const addToCalendar = () => {
    const file = toIcs({
      title: t("file.title", { state: central ? t("centralGov") : stateName }),
      id: central ? "india" : state,
      days: holidays.map((h) => ({ date: h.date, name: names(h.names), note: moonNote(h) })),
      made: new Date(),
    });
    const url = URL.createObjectURL(new Blob([file], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `holidays-2027-${central ? "india" : state}.ics`;
    a.click();
    // Safari on the phone reads the file a moment after the click.
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  const who: { key: string; icon: LucideIcon; text: string }[] = [
    { key: "offices", icon: Landmark, text: t(central ? "who.officesCentral" : "who.offices") },
    { key: "banks", icon: Building2, text: t(state === "tamil-nadu" ? "who.banksToo" : "who.banks") },
    { key: "schools", icon: School, text: t("who.schools") },
    { key: "private", icon: Briefcase, text: t("who.private") },
  ];

  const holidayRow = (h: Holiday) => (
    <li key={h.date} data-past={h.date < today || undefined} data-next={h === next || undefined}>
      <span className={s.tile}>
        <strong className="ftp-num">{Number(h.date.slice(8))}</strong>
        <span>{day(h.date, { weekday: "short" })}</span>
      </span>
      <span className={s.what}>
        {h.names.map((k) => (
          <span key={k}>
            {t(`name.${k}`)}
            {followsMoon(k) && <>{"\u00a0"}<Moon size={16} role="img" aria-label={t("moon.short")} /></>}
          </span>
        ))}
      </span>
    </li>
  );

  return (
    <ModulePage>
      <PageHeader title="" description={answer} />

      <FactStack>
        <FactPair>
          <PictureCard icon={CalendarHeart} title={t("next.title")}>
            {next ? (
              <div className={s.next}>
                <div aria-hidden className={s.leaf}>
                  <span className={s.leafMonth}>{day(next.date, { month: "long" })}</span>
                  <span className={`${s.leafDay} ftp-num`}>{Number(next.date.slice(8))}</span>
                  <span className={s.leafWeekday}>{day(next.date, { weekday: "long" })}</span>
                </div>
                <div className={s.nextWords}>
                  <p className={s.nextName}>{names(next.names)}</p>
                  <p className={s.nextDate}>{fullDay(next.date)}</p>
                  {/* Only the reader's clock knows how long it still is; the line keeps its place until then. */}
                  <p className={s.countdown}>{hydrated ? t("next.in", { n: inDays }) : " "}</p>
                  {moonNote(next) && <p className={s.moonLine}><Moon size={16} aria-hidden />{moonNote(next)}</p>}
                </div>
              </div>
            ) : (
              <p className={s.nextDate}>{t("answer.over")}</p>
            )}
            {/* On a phone the months start right below, so this is for wide screens. */}
            {after.length > 0 && (
              <div className={s.after}>
                <h3>{t("next.after")}</h3>
                <ul>
                  {after.map((h) => (
                    <li key={h.date}><strong>{names(h.names)}</strong><span>{fullDay(h.date)}</span></li>
                  ))}
                </ul>
              </div>
            )}
            <div className={s.add}>
              <ToolbarButton icon={CalendarPlus} onClick={addToCalendar}>{t("file.add")}</ToolbarButton>
            </div>
          </PictureCard>

          <PictureCard icon={Sun} title={t("long.title")}>
            {ahead.length > 0 ? (
              <>
                <ul className={s.longs}>
                  {weekends.rows.map((x) => (
                    <li key={x.days[0].date} data-wide={x.days.length > 4 || undefined}>
                      <p className={s.longHead}>
                        <strong>{t("long.days", { n: x.days.length })}</strong>
                        <span>
                          {x.names.length > 2 ? t("long.andMore", { name: t(`name.${x.names[0]}`), n: x.names.length - 1 }) : names(x.names)}
                          {/* The hard space keeps the moon beside the last word. */}
                          {x.moon && <>{"\u00a0"}<Moon size={16} role="img" aria-label={t("moon.short")} /></>}
                        </span>
                      </p>
                      <ol className={s.strip}>
                        {x.days.map((d) => (
                          <li key={d.date} data-holiday={d.holiday || undefined}>
                            <span>{day(d.date, { weekday: "short" })}</span>
                            <strong className="ftp-num">{Number(d.date.slice(8))}</strong>
                            <span>{day(d.date, { month: "short" })}</span>
                          </li>
                        ))}
                      </ol>
                    </li>
                  ))}
                </ul>
                {weekends.button}
                <p className={s.small}>{t("long.note")}</p>
              </>
            ) : (
              <p className={s.nextDate}>{t("long.none")}</p>
            )}
          </PictureCard>
        </FactPair>

        <PictureCard icon={CalendarDays} title={t("year.title")}>
          <p className={s.key}><Moon size={16} aria-hidden />{t("moon.key")}</p>
          <ol className={s.months} data-all={allMonths || undefined}>
            {MONTHS.map((m, i) => {
              const rows = holidays.filter((h) => h.date.startsWith(m));
              return (
                <li key={m} className={s.month} data-fold={i < firstMonth || i >= firstMonth + PHONE_MONTHS || undefined}>
                  <h3>{day(`${m}-01`, { month: "long" })}</h3>
                  {rows.length === 0 ? (
                    <p className={s.empty}>{t("year.empty")}</p>
                  ) : (
                    <ul className={s.rows}>{rows.map(holidayRow)}</ul>
                  )}
                </li>
              );
            })}
          </ol>
          <div className={s.phoneOnly}>
            <ShowAllButton expanded={allMonths} total={12} label={t("year.all")} onToggle={() => setAllMonths((v) => !v)} />
          </div>
          {LEAVES_OUT.includes(state) && <p className={s.aside}><Info size={18} aria-hidden /><span>{t(`leftOut.${state}`)}</span></p>}
        </PictureCard>

        <PictureCard icon={Landmark} title={t("who.title")}>
          <PhoneFold>
            <ul className={s.who}>
              {who.map((x) => (
                <li key={x.key}>
                  <IconChip icon={x.icon} size={40} />
                  <span><strong>{t(`who.name.${x.key}`)}</strong>{x.text}</span>
                </li>
              ))}
            </ul>
          </PhoneFold>
        </PictureCard>

        <SimpleWords title={t("why.title")}>{t("why.body")}</SimpleWords>
        <NextStep
          base={base}
          state={state}
          district={district}
          options={[
            { topic: "offices", question: t("goOffice.q"), action: t("goOffice.a") },
            { topic: "services", question: t("goService.q"), action: t("goService.a") },
            { topic: "places", question: t("goPlace.q"), action: t("goPlace.a") },
          ]}
        />
        <FactNotes
          notes={[t("notes.moon"), ...(central ? [t("notes.central", { state: stateName })] : NOTED.includes(state) ? [t(`notes.${state}`)] : []), t("notes.change")]}
          sources={[{ source, what: t(central ? "source.central" : "source.state", { state: stateName }), when: t("source.when") }]}
        />
        <PageActions locale={locale} district={district} moduleSlug="holidays" compare={false} shareText={next ? t("share", { place: name, name: names(next.names), day: fullDay(next.date) }) : answer} />
      </FactStack>
    </ModulePage>
  );
}
