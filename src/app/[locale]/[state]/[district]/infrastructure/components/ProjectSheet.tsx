/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 *
 * Everything we know about one project, in one plain sheet: what it is,
 * the facts (stage, money, dates, who), our notes, the news, the sources.
 * Rows without a value are left out. Names, agencies and news text stay as
 * published; our own record keeping ("Manual research filled 5 fields")
 * is not shown.
 */

"use client";

import type { InfraProject, InfraUpdate } from "@/hooks/useRealtimeData";
import { DetailSheet, DetailList } from "@/components/district/DetailSheet";
import { SheetBlock, SheetNote, SheetSmall } from "@/components/services-2/kit";
import { hostOf, safeUrl } from "@/components/money/TapCard";
import {
  budgetChange,
  budgetNow,
  finishDate,
  isPpp,
  isRecordKeeping,
  ownSourceLinks,
  politicalParty,
  projectName,
  shownProgress,
  type ProjectPoint,
} from "@/lib/civic/project-facts";
import { hasCourtMention, kindOf, stageOf } from "./infra-utils";
import { useInfraText } from "./infra-i18n";

const LINK: React.CSSProperties = { display: "inline-flex", alignItems: "center", minHeight: 44, color: "var(--ftp-brand)", overflowWrap: "anywhere" };

/** One news update: date, headline as published, summary, link. */
function NewsItem({ u }: { u: InfraUpdate }) {
  const { t, fullDate } = useInfraText();
  const url = safeUrl(u.newsUrl);
  return (
    <li style={{ padding: "12px 0", borderTop: "1px solid var(--ftp-border)" }}>
      <p className="ftp-label" style={{ fontWeight: 400 }}>{fullDate(u.date)}</p>
      <p className="ftp-body" style={{ fontWeight: 600 }}>{u.headline}</p>
      {u.summary && u.summary !== u.headline && <p className="ftp-body" style={{ color: "var(--ftp-text-2)" }}>{u.summary}</p>}
      {url && (
        <a href={url} target="_blank" rel="noopener noreferrer" className="ftp-body" style={LINK}>
          {u.newsSource ?? t("sheet.openNews")}
        </a>
      )}
    </li>
  );
}

export default function ProjectSheet({
  p,
  points,
  place,
  onClose,
}: {
  p: InfraProject | null;
  /** Our notes, worked out from the row (projectPoints). */
  points: ProjectPoint[];
  place?: string | null;
  onClose: () => void;
}) {
  const { t, m, kind, stage, inr, monthYear, fullDate } = useInfraText();
  if (!p) return null;

  const st = stageOf(p);
  const progress = shownProgress(p);
  const progressDate = p.lastNewsAt ?? p.lastVerifiedAt;
  const news = (p.updates ?? []).filter((u) => !isRecordKeeping(u));
  // Sources: links that are not already under the news, then names of offices without a link.
  const inNews = new Set(news.map((u) => safeUrl(u.newsUrl)));
  const links = new Map<string, string>();
  const names = new Set<string>();
  const add = (raw: string, name?: string | null) => {
    const url = /^https?:/i.test(raw.trim()) ? safeUrl(raw) : null;
    if (url) {
      if (!inNews.has(url) && !links.has(url)) links.set(url, name ?? (hostOf(url) === "news.google.com" ? t("sheet.googleNews") : hostOf(url) ?? url));
    } else if (!/^(admin-panel|seed-data|manual-research|ai-enrichment)$/.test(raw)) names.add(raw);
  };
  for (const u of p.updates ?? []) if (isRecordKeeping(u) && u.newsUrl) add(u.newsUrl);
  for (const l of ownSourceLinks(p)) add(l.url, l.name);

  const first = p.originalBudget ?? p.budget ?? null;
  const now = budgetNow(p);
  const change = budgetChange(p);
  const due = finishDate(p);
  const firstDue = p.originalEndDate ?? p.expectedEnd ?? null;
  const party = politicalParty(p.party);
  const people = (p.keyPeople ?? []).filter((k): k is NonNullable<typeof k> => Boolean(k?.name));
  const noteText = (pt: ProjectPoint): string => {
    if (pt.kind === "deadlinePassed") return t("v5.point.deadlinePassed", { months: pt.months });
    if (pt.kind === "noNews") return t("v5.point.noNews", { days: m.num(pt.days) });
    if (pt.kind === "maybeSame" || pt.kind === "sameDescription") return t(`v5.point.${pt.kind}`, { name: projectName(pt.name) });
    return t(`v5.point.${pt.kind}`);
  };

  return (
    <DetailSheet open onClose={onClose} title={projectName(p.name)} subtitle={[kind(kindOf(p)), place].filter(Boolean).join(" · ")}>
      <SheetNote>{p.description ?? t("v5.card.noDescription")}</SheetNote>

      <DetailList
        rows={[
          { label: t("sheet.statusNow"), value: stage(st) },
          { label: t("sheet.court"), value: hasCourtMention(p) ? t("card.courtHint") : null },
          { label: t("card.cancelReason"), value: st === "cancelled" ? p.cancellationReason : null },
          {
            label: t("card.progress"),
            value: progress !== null ? (progressDate ? t("sheet.progressAsOf", { pct: m.num(progress), date: fullDate(progressDate) }) : `${m.num(progress)}%`) : null,
          },
          { label: t(now !== null && now !== first ? "sheet.firstBudget" : "sheet.budget"), value: first ? inr(first) : null },
          { label: t("sheet.budgetNow"), value: now !== null && now !== first ? inr(now) : null },
          {
            label: t("sheet.change"),
            value:
              change && change.amount !== 0
                ? `${change.amount > 0 ? "+" : "−"}${inr(Math.abs(change.amount))} (${change.amount > 0 ? "+" : "−"}${m.num(Math.abs(Math.round(change.pct * 10) / 10))}%)`
                : null,
          },
          { label: t("sheet.released"), value: p.fundsReleased ? inr(p.fundsReleased) : null },
          { label: t("sheet.announced"), value: p.announcedDate ? monthYear(p.announcedDate) : null },
          { label: t("sheet.approved"), value: p.approvedDate ? monthYear(p.approvedDate) : null },
          { label: t("sheet.tender"), value: p.tenderDate ? monthYear(p.tenderDate) : null },
          { label: t("sheet.started"), value: p.actualStartDate ?? p.startDate ? monthYear((p.actualStartDate ?? p.startDate)!) : null },
          { label: t(p.revisedEndDate && due !== firstDue ? "sheet.firstEnd" : "sheet.expectedEnd"), value: st !== "completed" && firstDue ? monthYear(firstDue) : null },
          { label: t("sheet.revisedEnd"), value: st !== "completed" && p.revisedEndDate && due !== firstDue ? monthYear(p.revisedEndDate) : null },
          { label: t("sheet.finished"), value: st === "completed" && p.completionDate ? fullDate(p.completionDate) : null },
          { label: t("sheet.cancelled"), value: st === "cancelled" && p.cancelledDate ? monthYear(p.cancelledDate) : null },
          { label: t("sheet.announcedBy"), value: p.announcedBy ? (party && party.toUpperCase() !== p.announcedBy.trim().toUpperCase() ? `${p.announcedBy} (${party})` : p.announcedBy) : null },
          { label: t("sheet.agency"), value: p.executingAgency },
          { label: t("sheet.how"), value: isPpp(p.name) ? t("sheet.ppp") : null },
          { label: t("sheet.contractor"), value: p.contractor },
          {
            label: t("sheet.people"),
            value: people.length > 0 ? people.map((k) => (k.role ? `${k.name}, ${k.role}` : k.name)).join("; ") : null,
          },
        ]}
      />

      {points.length > 0 && (
        <SheetBlock title={t("v5.pointsTitle")}>
          <ul className="ftp-body" style={{ margin: 0, paddingInlineStart: 20, listStyle: "disc", display: "grid", gap: 4 }}>
            {points.map((pt) => (
              <li key={pt.kind}>{noteText(pt)}</li>
            ))}
          </ul>
        </SheetBlock>
      )}

      {news.length > 0 && (
        <SheetBlock title={t("sheet.updates")}>
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {news.map((u) => (
              <NewsItem key={u.id} u={u} />
            ))}
          </ul>
        </SheetBlock>
      )}

      {(links.size > 0 || names.size > 0) && (
        <SheetBlock title={t("sheet.sources")}>
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {[...links.entries()].slice(0, 12).map(([url, name]) => (
              <li key={url}>
                <a href={url} target="_blank" rel="noopener noreferrer" className="ftp-body" style={LINK}>{name}</a>
              </li>
            ))}
            {[...names].map((n) => (
              <li key={n} className="ftp-body">{n}</li>
            ))}
          </ul>
        </SheetBlock>
      )}

      <SheetSmall>{p.executingAgency ? t("timeline.footer", { agency: p.executingAgency }) : t("timeline.footerNoAgency")}</SheetSmall>
    </DetailSheet>
  );
}
