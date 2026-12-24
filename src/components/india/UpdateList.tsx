/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * The newest India figures under month headings: 20 at first, then 20 more
 * at a time. The rows arrive written; this only decides how many show.
 */
"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { groupByMonth } from "@/lib/india/topics";
import { IndiaSection, RowList, type ListRow } from "./parts";
import s from "./india.module.css";

const STEP = 20;

export type UpdateRow = ListRow & { month: string; monthName: string };

export default function UpdateList({ rows }: { rows: readonly UpdateRow[] }) {
  const t = useTranslations("page_india-updates");
  const [count, setCount] = useState(STEP);
  const shown = rows.slice(0, count);
  return (
    <>
      {groupByMonth(shown).map((g) => (
        <IndiaSection key={g.month} title={g.rows[0].monthName}>
          <RowList rows={g.rows} />
        </IndiaSection>
      ))}
      <p className={`${s.small} ${s.count}`} aria-live="polite">{t("shown", { shown: shown.length, total: rows.length })}</p>
      {count < rows.length && (
        <button type="button" className={s.more} onClick={() => setCount((n) => n + STEP)}>
          {t("showMore")}
        </button>
      )}
    </>
  );
}
