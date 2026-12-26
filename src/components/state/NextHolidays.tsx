/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The next few holidays. The page is a file that may be opened days after it
// was made, so days that have passed are left out in the browser.
"use client";

import { useClientNow } from "@/hooks/useClientNow";
import s from "./state.module.css";

export interface HolidayRow {
  /** YYYY-MM-DD */
  date: string;
  name: string;
  day: string;
  month: string;
  weekday: string;
  /** That the moon may move the date. */
  note?: string;
}

const SHOWN = 5;

export default function NextHolidays({ rows, over }: { rows: HolidayRow[]; over: string }) {
  const now = useClientNow();
  const today = now ? new Date(now + 330 * 60_000).toISOString().slice(0, 10) : "";
  const next = rows.filter((r) => r.date >= today).slice(0, SHOWN);
  if (next.length === 0) return <p className="ftp-body">{over}</p>;
  return (
    <ol className={s.days}>
      {next.map((r) => (
        <li key={r.date + r.name}>
          <time dateTime={r.date} className={s.day}>
            <b className="ftp-num">{r.day}</b>
            <span>{r.month}</span>
          </time>
          <span className={s.dayName}>
            <span className="ftp-title">{r.name}</span>
            <span className={s.small}>{r.weekday}{r.note && <> · {r.note}</>}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
