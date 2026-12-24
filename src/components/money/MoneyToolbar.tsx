/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The end of a module page: the Download CSV / Share / Compare buttons,
// translated (v5: the "not an official website" line lives once in the
// district shell's verification panel). Share
// is the site's one ShareButton.
"use client";

import { useTranslations } from "next-intl";
import { ArrowLeftRight, Download } from "lucide-react";
import { Toolbar, ToolbarButton } from "@/components/district/ui";
import ShareButton from "@/components/district/ShareButton";

export default function MoneyToolbar({
  compareHref,
  onCsv,
  csvDisabled,
}: {
  /** No longer used: the page's own title is shared. */
  shareTitle?: string;
  compareHref?: string;
  onCsv?: () => void;
  csvDisabled?: boolean;
}) {
  const t = useTranslations("page_money");

  return (
    <Toolbar label={t("actions.label")}>
      {onCsv && (
        <ToolbarButton icon={Download} onClick={onCsv} disabled={csvDisabled}>
          {t("actions.csv")}
        </ToolbarButton>
      )}
      <ShareButton />
      {compareHref && (
        <ToolbarButton icon={ArrowLeftRight} href={compareHref}>
          {t("actions.compare")}
        </ToolbarButton>
      )}
    </Toolbar>
  );
}

/** Turn rows into a CSV file and start a download in the browser. */
export function downloadCsv(filename: string, rows: Array<Record<string, string | number | null | undefined>>) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [headers.map(esc).join(","), ...rows.map((r) => headers.map((h) => esc(r[h])).join(","))].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
