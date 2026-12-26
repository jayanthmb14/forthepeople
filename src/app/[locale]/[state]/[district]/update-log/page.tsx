/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// What changed and when — "What changed on my district's pages, and when?"
//
//   title → how many changes, and the newest → a filter by who made them →
//   the changes by day, each with the emoji of its page, eight lines first, then "Show older changes" →
//   Share. A line opens a sheet with every entry behind it.
//
// Data: GET /api/data/update-log (newest first, cursor paging). `filter`
// narrows it ("scrapers" is only the API's key for automatic updates).
// `?module=<slug>` shows one page's changes. The person behind an admin
// edit is never shown. Notes are shown as logged (English), in the sheet.
"use client";

import { use, useCallback, useMemo, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { CalendarDays, FileUp, Layers, PencilLine, RefreshCw, type LucideIcon } from "lucide-react";
import TopicChip from "@/components/community/TopicChip";
import IconTitle from "@/components/community/IconTitle";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import { Chips, EmptyState, ErrorBlock, LoadingShell, ModulePage, PageHeader, PrimaryButton, ToolbarButton, formatIST } from "@/components/district/ui";
import { DetailSheet, DetailList } from "@/components/district/DetailSheet";
import { PageActions } from "@/components/district/page-kit";
import { Row, Rows } from "@/components/services-2/rows";
import { byDay, changeLines, type ChangeRow } from "@/lib/change-lines";
import { getModuleMeta, hueClass } from "@/lib/design/hues";
import { useUrlQuery } from "@/hooks/useUrlQuery";
import { useDistrictName, useFormat, useModuleText } from "@/i18n/client";
import { API_STALE_MS, apiKey, fetchJson } from "@/lib/api-client";
import { updateLogUrl } from "@/lib/page-queries";

interface UpdateLogResponse {
  data: ChangeRow[];
  total: number;
  nextCursor: string | null;
}

const FILTERS = ["all", "scrapers", "admin", "seeds"] as const;
type Filter = (typeof FILTERS)[number];
const FILTER_ICON: Record<Filter, LucideIcon> = { all: Layers, scrapers: RefreshCw, admin: PencilLine, seeds: FileUp };

/** Who made the change → message key. */
const BY: Record<string, string> = { scraper: "byAuto", cron: "byAuto", admin_edit: "byAdmin", api: "byImport", ai_bot: "byAi" };
/** Kinds of change with a sentence of their own (line.<kind>). */
const ACTIONS = new Set(["create", "update", "delete"]);
/** Pages with their own wording for "N new …" (line.<slug>). */
const OWN_WORDS = new Set(["news", "weather", "crops"]);

/** Lines shown before "Show older changes". */
const FIRST_LINES = 8;
/** Entries listed in one line's sheet before "and N more". */
const SHEET_ROWS = 25;

/** "Mandya Industrial Hub: ANNOUNCEMENT" → "Mandya Industrial Hub: announcement". */
function tidyNote(note: string): string {
  return note.replace(/:\s*([A-Z][A-Z_]+)\s*$/, (_, tag: string) => `: ${tag.toLowerCase().replace(/_/g, " ")}`);
}

function UpdateLogInner({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const t = useTranslations("page_update-log");
  const f = useFormat();
  const mt = useModuleText();
  const districtName = useDistrictName(state, district);
  const base = `/${locale}/${state}/${district}`;
  const moduleParam = useUrlQuery().get("module");
  const moduleFilter = moduleParam && getModuleMeta(moduleParam) ? moduleParam : null;
  const [filter, setFilter] = useState<Filter>("all");
  const [older, setOlder] = useState(false);
  const [openKey, setOpenKey] = useState<string | null>(null);
  // Stable, so the sheet's focus handling does not re-run on every render.
  const closeSheet = useCallback(() => setOpenKey(null), []);

  const { data, isLoading, error, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery<UpdateLogResponse>({
    queryKey: apiKey({ url: updateLogUrl(district, filter, moduleFilter), part: "pages" }),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => fetchJson<UpdateLogResponse>(updateLogUrl(district, filter, moduleFilter, pageParam as string | null)),
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    staleTime: API_STALE_MS,
  });

  const lines = useMemo(() => changeLines((data?.pages ?? []).flatMap((p) => p.data)), [data]);
  const total = data?.pages[0]?.total ?? 0;
  const newest = data?.pages[0]?.data[0] ?? null;
  const shown = older ? lines : lines.slice(0, FIRST_LINES);
  const more = lines.length > shown.length || hasNextPage;
  const showOlder = () => {
    if (older || lines.length <= FIRST_LINES) void fetchNextPage();
    setOlder(true);
  };

  const pageName = (slug: string | null) => (slug ? (getModuleMeta(slug) ? mt.label(slug) : slug) : t("otherData"));
  /** "3 new news stories" / "1 entry changed", built from the log's fields. */
  const words = (moduleName: string | null, action: string, n: number) =>
    t(action === "create" && moduleName && OWN_WORDS.has(moduleName) ? `line.${moduleName}` : `line.${ACTIONS.has(action) ? action : "update"}`, { n });
  const how = (source: string) => (BY[source] ? t(`how.${BY[source]}`) : source);
  const records = (r: ChangeRow) => (r.recordCount && r.recordCount > 0 ? r.recordCount : 1);
  const hhmm = (ts: string) => f.time(ts, { hour: "numeric", minute: "2-digit" });

  const open = openKey ? lines.find((l) => l.key === openKey) ?? null : null;
  const openSlug = open?.moduleName && getModuleMeta(open.moduleName) ? open.moduleName : null;

  return (
    <ModulePage>
      <PageHeader
        title={mt.label("update-log")}
        description={
          newest && filter === "all" && !moduleFilter
            ? t("answer", { total, count: f.number(total), district: districtName, page: pageName(newest.moduleName) })
            : mt.description("update-log")
        }
        backHref={base}
        freshness={newest ? { asOf: newest.timestamp } : undefined}
      />

      {moduleFilter ? (
        <div style={{ display: "flex", alignItems: "center", gap: "8px 12px", flexWrap: "wrap" }}>
          <p className="ftp-body">{t("onlyPage", { page: pageName(moduleFilter) })}</p>
          <ToolbarButton href={`${base}/update-log`}>{t("showAllPages")}</ToolbarButton>
        </div>
      ) : (
        <Chips label={t("filterLabel")} items={FILTERS.map((id) => ({ value: id, label: t(`tabs.${id}`), icon: FILTER_ICON[id] }))} value={filter} onChange={(v) => { setFilter(v as Filter); setOlder(false); }} />
      )}

      <div style={{ marginTop: 16 }}>
        {isLoading && <LoadingShell rows={5} />}
        {error && <ErrorBlock />}
        {!isLoading && !error && lines.length === 0 && <EmptyState title={t("emptyTitle")} body={t("emptyBody")} />}
      </div>

      {byDay(shown).map((d) => (
        <section key={d.day} style={{ marginTop: 24 }}>
          <h2 className="ftp-title" style={{ marginBottom: 8 }}>
            <IconTitle icon={CalendarDays}>{f.date(d.lines[0].newest, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</IconTitle>
          </h2>
          <Rows>
            {d.lines.map((l) => (
              <Row
                key={l.key}
                media={<TopicChip slug={l.moduleName} />}
                title={pageName(l.moduleName)}
                sub={t("lineSummary", { what: words(l.moduleName, l.action, l.records), how: how(l.source) })}
                aside={<span style={{ color: "var(--ftp-text-2)" }}>{hhmm(l.newest)}</span>}
                onOpen={() => setOpenKey(l.key)}
              />
            ))}
          </Rows>
        </section>
      ))}

      {!isLoading && lines.length > 0 && more && (
        <div style={{ marginTop: 12 }}>
          <ToolbarButton onClick={showOlder} disabled={isFetchingNextPage}>{isFetchingNextPage ? t("loading") : t("loadMore")}</ToolbarButton>
        </div>
      )}

      <div style={{ marginTop: 24 }}>
        <PageActions locale={locale} district={district} moduleSlug="update-log" compare={false} />
      </div>

      <DetailSheet
        open={open !== null}
        onClose={closeSheet}
        title={open ? pageName(open.moduleName) : ""}
        media={open ? <TopicChip slug={open.moduleName} /> : undefined}
        hueClassName={openSlug ? hueClass(openSlug) : undefined}
        subtitle={open ? t("lineSummary", { what: words(open.moduleName, open.action, open.records), how: how(open.source) }) : undefined}
        footer={openSlug ? <PrimaryButton href={`${base}/${openSlug}`}>{t("openPage", { page: pageName(openSlug) })}</PrimaryButton> : null}
      >
        {open && (
          <>
            <DetailList
              rows={[
                { label: t("rowWhen"), value: open.oldest === open.newest ? formatIST(open.newest, f.intl) : `${formatIST(open.oldest, f.intl)} – ${formatIST(open.newest, f.intl)}` },
                { label: t("rowEntries"), value: f.number(open.rows.length) },
                { label: t("rowTable"), value: open.rows[0]?.tableName, lang: "en" },
              ]}
            />
            <h3 className="ftp-title">{t("entriesTitle")}</h3>
            <p className="ftp-label">{t("entriesNote")}</p>
            <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>
              {open.rows.slice(0, SHEET_ROWS).map((r) => (
                <li key={r.id} className="ftp-body" style={{ display: "flex", gap: 12 }}>
                  <span style={{ color: "var(--ftp-text-2)", minWidth: 44 }}>{hhmm(r.timestamp)}</span>
                  <span lang={r.description ? "en" : undefined} style={{ minWidth: 0, overflowWrap: "anywhere" }}>
                    {r.description ? tidyNote(r.description) : words(r.moduleName, r.action, records(r))}
                  </span>
                </li>
              ))}
            </ul>
            {open.rows.length > SHEET_ROWS && <p className="ftp-body">{t("andMore", { n: open.rows.length - SHEET_ROWS })}</p>}
          </>
        )}
      </DetailSheet>
    </ModulePage>
  );
}

export default function UpdateLogPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const mt = useModuleText();
  return (
    <ModuleErrorBoundary moduleName={mt.label("update-log")}>
      <UpdateLogInner params={params} />
    </ModuleErrorBoundary>
  );
}
