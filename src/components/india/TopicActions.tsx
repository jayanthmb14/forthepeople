/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * The buttons at the end of an India topic, as on the district pages: its
 * figures as a CSV file, and Share with the answer, its date and source.
 */
"use client";

import { useTranslations } from "next-intl";
import { Download } from "lucide-react";
import ShareButton from "@/components/district/ShareButton";
import { Toolbar, ToolbarButton } from "@/components/district/ui";
import { downloadCSV } from "@/lib/csv";

/** One figure as it goes into the file: the raw value, so it can be used in a sheet. */
export type FigureRow = { figure: string; value: number | null; unit: string | null; period: string; source: string; source_url: string };

export default function TopicActions({ slug, rows, shareText }: { slug: string; rows: FigureRow[]; shareText: string }) {
  const t = useTranslations("page_pagekit");
  return (
    <div style={{ marginTop: 32 }}>
      <Toolbar label={t("actions")}>
        <ToolbarButton icon={Download} onClick={() => downloadCSV(rows, `india-${slug}.csv`)}>{t("csv")}</ToolbarButton>
        <ShareButton text={shareText} />
      </Toolbar>
    </div>
  );
}
