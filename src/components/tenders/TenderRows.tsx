/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Tenders as rows: an icon for what is being bought, the title, by whom, its value when the
// portal states one, and the last date to bid. A row opens the tender's own
// page. Titles and buyers stay exactly as published.
"use client";

import { useTranslations } from "next-intl";
import { IconChip, Pill, useShowAll } from "@/components/district/ui";
import { useClientNow } from "@/components/district/page-kit";
import { useMoney } from "@/components/money/useMoney";
import { Row, Rows } from "@/components/services-2/rows";
import { useFormat } from "@/i18n/client";
import { daysLeft } from "@/lib/tenders/view";
import type { TenderRowData } from "@/lib/page-queries";
import { purchaseIcon } from "./icons";

/** This many days or fewer before the last date, the row says it in amber. */
const SOON_DAYS = 3;

const STATUSES = ["OPEN_FOR_BIDS", "PUBLISHED", "BID_CLOSED", "UNDER_EVALUATION", "AWARDED", "CANCELLED", "RETENDERED", "COMPLETED", "NO_BID"];

/** Status in the reader's language; an unknown one is shown as sent. */
export function useTenderStatus() {
  const t = useTranslations("page_tenders");
  return (status: string): string => (STATUSES.includes(status) ? t(`status.${status}`) : status);
}

/** "Today", "3 days left"; nothing before the browser's clock is known or after the deadline. */
export function useTimeLeft() {
  const t = useTranslations("page_tenders");
  const now = useClientNow();
  return (deadline: string): string | null => {
    const days = now === null ? null : daysLeft(deadline, now);
    return days === null ? null : t("left", { n: days });
  };
}

export default function TenderRows({ tenders, base, label, closed }: { tenders: readonly TenderRowData[]; base: string; label: string; closed?: boolean }) {
  const t = useTranslations("page_tenders");
  const f = useFormat();
  const m = useMoney();
  const status = useTenderStatus();
  const timeLeft = useTimeLeft();
  const now = useClientNow();
  const { rows, button } = useShowAll(tenders);
  return (
    <>
      <Rows label={label}>
        {rows.map((x) => {
          const left = closed ? null : timeLeft(x.bidSubmissionEnd);
          const days = now === null ? null : daysLeft(x.bidSubmissionEnd, now);
          return (
            <Row
              key={x.id}
              media={<IconChip icon={purchaseIcon(x.title, x.category?.name)} size={36} />}
              href={`${base}/${x.id}`}
              title={x.title}
              titleLang="en"
              longTitle
              sub={[
                x.authority.name,
                Number(x.estimatedValueInr) > 0 ? m.short(x.estimatedValueInr) : null,
                x.mseReserved ? t("tag.mse") : null,
                x.startupExempt ? t("tag.startup") : null,
              ]
                .filter(Boolean)
                .join(" · ")}
              aside={
                <>
                  <span style={{ display: "block" }}>
                    {closed ? status(x.status) : t("closes", { date: f.date(x.bidSubmissionEnd, { day: "numeric", month: "short" }) })}
                  </span>
                  <span style={{ display: "block", color: "var(--ftp-text-2)" }}>
                    {closed ? (
                      f.date(x.bidSubmissionEnd, { day: "numeric", month: "short", year: "numeric" })
                    ) : left && days !== null && days <= SOON_DAYS ? (
                      <Pill tone="warn">{left}</Pill>
                    ) : (
                      left
                    )}
                  </span>
                </>
              }
            />
          );
        })}
      </Rows>
      {button}
    </>
  );
}
