/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The days Govt offices usually open, Monday to Sunday: an open or a shut
// door per day, today with a ring. Only for a state whose hours were checked
// against an official order (StateConfig.officeHours). Text: page_offices.
"use client";

import { DoorClosed, DoorOpen } from "lucide-react";
import { useTranslations } from "next-intl";
import s from "./office-week.module.css";

/** Mon … Sun, the order people read a week in (0 = Sunday). */
const WEEK = [1, 2, 3, 4, 5, 6, 0];

export default function OfficeWeek({ days, someDays, today, dayName, hours }: {
  days: readonly number[];
  /** Open on some of these days only (the 1st, 3rd and 5th Saturday). */
  someDays: readonly number[];
  /** 0 = Sunday; null until the browser knows the day in India. */
  today: number | null;
  dayName: (day: number, style: "short" | "long") => string;
  /** The usual hours, when the page has not said them yet. */
  hours?: string | null;
}) {
  const t = useTranslations("page_offices");
  return (
    <div className="ftp-card" style={{ padding: 16 }}>
      <ol className={s.week} aria-label={t("week.title")}>
        {WEEK.map((d) => {
          const state = someDays.includes(d) ? "some" : days.includes(d) ? "open" : "closed";
          const Door = state === "closed" ? DoorClosed : DoorOpen;
          return (
            <li key={d} className={s.day} data-state={state} data-today={d === today}>
              <span aria-hidden className={s.name}>{dayName(d, "short")}</span>
              <span className="sr-only">{dayName(d, "long")}{d === today ? ` (${t("week.today")})` : ""}: </span>
              <Door size={22} aria-hidden />
              <span className={s.word}>{t(`week.${state}`)}</span>
            </li>
          );
        })}
      </ol>
      <p className="ftp-body" style={{ marginTop: 12, color: "var(--ftp-text-2)" }}>
        {hours && <>{t("week.hours", { hours })} </>}
        {t("week.note", { some: someDays.length > 0 ? "yes" : "no" })}
      </p>
    </div>
  );
}
